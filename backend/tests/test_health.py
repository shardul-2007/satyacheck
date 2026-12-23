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
