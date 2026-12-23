"""Tests for Patram 1.5 providers, client operations, and abstention handling."""

from pathlib import Path

import httpx
from PIL import Image

from app.config import Settings
from app.services.patram_client import (
    PatramClient,
    create_patram_adapter,
    get_patram_adapter,
    reset_patram_adapter_cache,
)
from app.services.providers import TransformersProvider, UnconfiguredProvider, VLLMProvider


def _make_sample_png(tmp_path: Path) -> Path:
    path = tmp_path / "sample.png"
    Image.new("RGB", (500, 500), color="white").save(path, format="PNG")
    return path


def test_adapter_factory_and_worker_singleton() -> None:
    reset_patram_adapter_cache()
    s_none = Settings(patram_provider="none")
    assert isinstance(create_patram_adapter(s_none), UnconfiguredProvider)
    assert isinstance(create_patram_adapter(Settings(patram_provider="vllm")), VLLMProvider)
    assert isinstance(
        create_patram_adapter(Settings(patram_provider="transformers")),
        TransformersProvider,
    )

    first = get_patram_adapter(s_none)
    second = get_patram_adapter(s_none)
    assert first is second


def test_unconfigured_provider_reports_model_not_configured(tmp_path: Path) -> None:
    provider = UnconfiguredProvider(model_id="bharatgenai/Patram1.5-7B")
    health = provider.health()
    assert health.availability_state == "MODEL NOT CONFIGURED"
    assert health.reachable is False

    img = _make_sample_png(tmp_path)
    raw = provider.infer(img, "Extract total")
    assert raw.status == "NOT_CONFIGURED"
    assert raw.raw_text is None


def test_vllm_provider_sends_multimodal_payload_and_retries(tmp_path: Path) -> None:
    calls = {"count": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/models"):
            return httpx.Response(200, json={"data": [{"id": "bharatgenai/Patram1.5-7B"}]})
        calls["count"] += 1
        if calls["count"] == 1:
            return httpx.Response(503, json={"error": "warming up"})
        content = (
            '{"page_number": 1, "fields": [{"field_name": "grand_total", '
            '"value": "INR 1,180.00", "normalized_value": 1180.0, '
            '"data_type": "currency", "source_page": 1, '
            '"evidence_quote": "Grand Total: INR 1,180.00", '
            '"model_abstained": false, "ambiguity_flag": false, '
            '"bounding_box": [0.1, 0.2, 0.9, 0.3]}]}'
        )
        return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})

    transport = httpx.MockTransport(handler)
    provider = VLLMProvider(
        model_id="bharatgenai/Patram1.5-7B",
        base_url="http://localhost:8001/v1",
        max_retries=1,
        transport=transport,
    )
    assert provider.health().availability_state == "REAL MODEL AVAILABLE"

    client = PatramClient(provider)
    result = client.extract_structured_fields(
        _make_sample_png(tmp_path), ["grand_total"], page_number=1
    )
    assert calls["count"] == 2
    assert result.raw_response.status == "OK"
    assert len(result.fields) == 1
    field = result.fields[0]
    assert field.value == "INR 1,180.00"
    assert field.normalized_value == 1180.0
    assert field.evidence_status == "AVAILABLE"
    assert field.bounding_box == [0.1, 0.2, 0.9, 0.3]


def test_vllm_provider_rejects_malformed_response(tmp_path: Path) -> None:
    transport = httpx.MockTransport(lambda _req: httpx.Response(200, json={"choices": []}))
    provider = VLLMProvider(
        model_id="bharatgenai/Patram1.5-7B",
        base_url="http://localhost:8001/v1",
        max_retries=0,
        transport=transport,
    )
    raw = provider.infer(_make_sample_png(tmp_path), "Extract total")
    assert raw.status == "ERROR"
    assert raw.raw_text is None


def test_client_abstention_and_never_fabricates_bounding_boxes(tmp_path: Path) -> None:
    content = (
        '{"field_name": "tax_amount", "value": "I don\'t know - blurred", '
        '"normalized_value": null, "data_type": "currency", "source_page": 1, '
        '"evidence_quote": null, "model_abstained": false, '
        '"bounding_box": [99, 99, 99, 99]}'
    )
    transport = httpx.MockTransport(
        lambda _req: httpx.Response(200, json={"choices": [{"message": {"content": content}}]})
    )
    provider = VLLMProvider(
        model_id="bharatgenai/Patram1.5-7B",
        base_url="http://localhost:8001/v1",
        transport=transport,
    )
    client = PatramClient(provider)
    qa = client.answer_question(_make_sample_png(tmp_path), "What is the tax amount?")
    assert qa.answer_field.model_abstained is True
    assert qa.answer_field.value is None
    assert qa.answer_field.evidence_status == "UNAVAILABLE"
    assert qa.answer_field.bounding_box is None


def test_client_targeted_recheck_detects_disagreement(tmp_path: Path) -> None:
    content = (
        '{"field_name": "grand_total", "value": "INR 1,280.00", '
        '"normalized_value": 1280.0, "data_type": "currency", "source_page": 1, '
        '"evidence_quote": "Grand Total: INR 1,280.00", "model_abstained": false}'
    )
    transport = httpx.MockTransport(
        lambda _req: httpx.Response(200, json={"choices": [{"message": {"content": content}}]})
    )
    provider = VLLMProvider(
        model_id="bharatgenai/Patram1.5-7B",
        base_url="http://localhost:8001/v1",
        transport=transport,
    )
    client = PatramClient(provider)
    recheck = client.recheck_field(
        _make_sample_png(tmp_path), "grand_total", primary_value=1180.0, page_number=1
    )
    assert recheck.agrees_with_primary is False
    assert recheck.recheck_field.normalized_value == 1280.0
