"""Tests for the /api/health endpoint and availability state reporting."""

from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import create_app
from app.services.patram_client import reset_patram_adapter_cache


def test_health_endpoint_unconfigured_patram() -> None:
    """Health endpoint reports MODEL NOT CONFIGURED and never exposes secrets."""
    reset_patram_adapter_cache()
    app = create_app()
    test_settings = Settings(
        satyacheck_env="test",
        patram_provider="none",
        hf_token="hf_super_secret_do_not_leak",  # type: ignore[arg-type]
        patram_vllm_api_key="vllm_super_secret_do_not_leak",  # type: ignore[arg-type]
    )
    app.dependency_overrides[get_settings] = lambda: test_settings

    client = TestClient(app)
    response = client.get("/api/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "degraded"
    assert payload["service"] == "SatyaCheck API"
    assert payload["patram"]["provider"] == "none"
    assert payload["patram"]["model_id"] == "bharatgenai/Patram1.5-7B"
    assert payload["patram"]["configured"] is False
    assert payload["patram"]["reachable"] is False
    assert payload["patram"]["availability_state"] == "MODEL NOT CONFIGURED"
    assert payload["patram"]["status"] == "NOT_CONFIGURED"

    raw_body = response.text
    assert "hf_super_secret_do_not_leak" not in raw_body
    assert "vllm_super_secret_do_not_leak" not in raw_body


def test_ready_endpoint_returns_503_when_not_configured() -> None:
    reset_patram_adapter_cache()
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        satyacheck_env="test", patram_provider="none"
    )
    client = TestClient(app)
    resp = client.get("/ready")
    assert resp.status_code == 503
    body = resp.json()
    assert body["ready"] is False
    assert body["availability_state"] == "MODEL NOT CONFIGURED"


def test_patram_model_and_port_env_aliases(monkeypatch: object) -> None:
    monkeypatch.setenv("PATRAM_MODEL", "bharatgenai/Patram1.5-7B")  # type: ignore[attr-defined]
    monkeypatch.setenv("PORT", "7860")  # type: ignore[attr-defined]
    s = Settings(satyacheck_env="test")
    assert s.patram_model_id == "bharatgenai/Patram1.5-7B"
    assert s.backend_port == 7860


def test_api_status_alias_and_model_id_env(monkeypatch: object) -> None:
    reset_patram_adapter_cache()
    monkeypatch.setenv("MODEL_ID", "bharatgenai/Patram1.5-7B")  # type: ignore[attr-defined]
    app = create_app()
    client = TestClient(app)
    resp = client.get("/api/status")
    assert resp.status_code == 200
    assert resp.json()["patram"]["model_id"] == "bharatgenai/Patram1.5-7B"


def test_transformers_health_distinguishes_not_loaded_loading_ready_failed(
    monkeypatch: object,
) -> None:
    from app.services.providers.transformers_provider import TransformersProvider

    monkeypatch.setattr(TransformersProvider, "_dependencies_available", staticmethod(lambda: True))
    provider = TransformersProvider(model_id="bharatgenai/Patram1.5-7B")

    # 1. Not loaded yet (must NOT report MODEL LOADING)
    h_init = provider.health()
    assert h_init.status == "NOT_LOADED"
    assert h_init.availability_state == "MODEL NOT LOADED"

    # 2. Actively loading
    provider._loading = True
    h_loading = provider.health()
    assert h_loading.status == "LOADING"
    assert h_loading.availability_state == "MODEL LOADING"
    provider._loading = False

    # 3. Failed
    provider._load_error = "CUDA out of memory"
    h_failed = provider.health()
    assert h_failed.status == "FAILED"
    assert h_failed.availability_state == "MODEL ERROR"
    provider._load_error = None

    # 4. Ready
    provider._model = object()
    provider._processor = object()
    provider._resolved_device = "cuda:0"
    h_ready = provider.health()
    assert h_ready.status == "READY"
    assert h_ready.availability_state == "REAL MODEL AVAILABLE"


def test_cors_origins_parses_comma_separated_and_json(monkeypatch: object) -> None:
    monkeypatch.setenv(  # type: ignore[attr-defined]
        "ALLOWED_ORIGINS",
        "https://frontend-seven-ecru-61la4jq9i8.vercel.app, http://localhost:3000",
    )
    s = Settings(satyacheck_env="test")
    assert s.cors_origins == [
        "https://frontend-seven-ecru-61la4jq9i8.vercel.app",
        "http://localhost:3000",
    ]


def test_benchmark_reports_dir_override(tmp_path: object) -> None:
    from pathlib import Path

    from app.api.routes.benchmarks import resolve_reports_dir

    custom_dir = Path(str(tmp_path))
    s = Settings(satyacheck_env="test", benchmark_reports_dir=str(custom_dir))
    assert resolve_reports_dir(s) == custom_dir
