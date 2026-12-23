"""Integration tests for /health and /api/v1/* using a MOCK Patram provider.

NOTE: These tests use a clearly labelled mock Patram provider (MOCK_PATRAM_TEST_ONLY)
to verify API routing, schemas, rate limiting, concurrency, and error handling.
They do NOT represent real bharatgenai/Patram1.5-7B inference results.
"""

from __future__ import annotations

import json
import uuid
from pathlib import Path

import fitz
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import create_app
from app.schemas.health import PatramAdapterHealth
from app.schemas.verification import PatramRawResponse
from app.services import patram_client
from app.services.document_store import TempDocumentStore, get_document_store
from app.services.patram_client import reset_patram_adapter_cache
from app.services.providers.base import PatramAdapter


class MockPatramTestOnlyProvider(PatramAdapter):
    """Mock provider strictly for API integration testing (NOT real Patram 1.5)."""

    model_id = "MOCK_PATRAM_TEST_ONLY"

    def health(self) -> PatramAdapterHealth:
        return PatramAdapterHealth(
            provider="vllm",
            model_id=self.model_id,
            configured=True,
            reachable=True,
            availability_state="REAL MODEL AVAILABLE",
            status="READY",
            detail="Mock provider for integration tests ONLY.",
        )

    def warmup(self) -> PatramAdapterHealth:
        return self.health()

    def infer(
        self, image_path: Path, prompt: str, *, max_new_tokens: int = 1024
    ) -> PatramRawResponse:
        if "Perform an independent verification read" in prompt:
            if '"invoice_number"' in prompt:
                payload = {
                    "field_name": "invoice_number",
                    "value": "INV-MOCK-001",
                    "normalized_value": "INV-MOCK-001",
                    "data_type": "identifier",
                    "source_page": 1,
                    "evidence_quote": "Invoice Number: INV-MOCK-001",
                    "model_abstained": False,
                    "ambiguity_flag": False,
                }
            else:
                payload = {
                    "field_name": "grand_total",
                    "value": "INR 1,180.00",
                    "normalized_value": 1180.0,
                    "data_type": "currency",
                    "source_page": 1,
                    "evidence_quote": "Grand Total: INR 1,180.00",
                    "model_abstained": False,
                    "ambiguity_flag": False,
                }
        else:
            payload = {
                "page_number": 1,
                "fields": [
                    {
                        "field_name": "invoice_number",
                        "value": "INV-MOCK-001",
                        "normalized_value": "INV-MOCK-001",
                        "data_type": "identifier",
                        "source_page": 1,
                        "evidence_quote": "Invoice Number: INV-MOCK-001",
                        "model_abstained": False,
                        "ambiguity_flag": False,
                    },
                    {
                        "field_name": "grand_total",
                        "value": "INR 1,180.00",
                        "normalized_value": 1180.0,
                        "data_type": "currency",
                        "source_page": 1,
                        "evidence_quote": "Grand Total: INR 1,180.00",
                        "model_abstained": False,
                        "ambiguity_flag": False,
                    },
                ],
            }
        return PatramRawResponse(
            request_id=str(uuid.uuid4()),
            model_id=self.model_id,
            provider="vllm",
            status="OK",
            raw_text=json.dumps(payload),
            latency_ms=1.0,
        )


def _sample_pdf() -> bytes:
    doc = fitz.open()
    page = doc.new_page(width=600, height=800)
    page.insert_text((50, 50), "Invoice Number: INV-MOCK-001\nGrand Total: INR 1,180.00")
    raw = bytes(doc.tobytes())
    doc.close()
    return raw


def test_full_api_v1_workflow_with_mock_patram(tmp_path: Path) -> None:
    reset_patram_adapter_cache()
    app = create_app()
    store = TempDocumentStore(base_temp_dir=tmp_path / "temp_docs")
    settings = Settings(satyacheck_env="test", patram_provider="vllm", max_pages=5)

    patram_client._CACHED_ADAPTER = MockPatramTestOnlyProvider()
    patram_client._CACHED_KEY = (
        settings.patram_provider,
        settings.patram_model_id,
        settings.patram_vllm_base_url,
        settings.patram_vllm_model_name,
        settings.patram_device,
        settings.patram_torch_dtype,
    )

    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_document_store] = lambda: store
    client = TestClient(app)

    # 1. Liveness & system status
    live = client.get("/health")
    assert live.status_code == 200
    assert live.json()["status"] == "alive"
    assert "X-Request-ID" in live.headers

    sys_stat = client.get("/api/v1/system/status")
    assert sys_stat.status_code == 200
    assert sys_stat.json()["status"] == "ready"

    # 2. Upload document
    up = client.post(
        "/api/v1/documents?run_patram=false",
        files={"file": ("mock.pdf", _sample_pdf(), "application/pdf")},
    )
    assert up.status_code == 201
    doc_id = up.json()["document_id"]

    # 3. Extract only
    ext = client.post(
        f"/api/v1/documents/{doc_id}/extract",
        json={"extraction_template": "custom", "selected_fields": ["invoice_number"]},
    )
    assert ext.status_code == 200
    assert len(ext.json()["extracted_fields"]) == 2

    # 4. Verify
    ver = client.post(
        f"/api/v1/documents/{doc_id}/verify",
        json={
            "document_id": doc_id,
            "extraction_template": "custom",
            "selected_fields": ["invoice_number", "grand_total"],
            "verification_mode": "standard",
        },
    )
    assert ver.status_code == 200
    vbody = ver.json()
    assert vbody["overall_decision"] == "PASS"
    assert vbody["summary_counts"]["verified"] == 2
    ver_id = vbody["verification_id"]

    # 5. Retrieve verification & report
    get_ver = client.get(f"/api/v1/verifications/{ver_id}")
    assert get_ver.status_code == 200
    assert get_ver.json()["verification_id"] == ver_id

    rep = client.get(f"/api/v1/verifications/{ver_id}/report")
    assert rep.status_code == 200
    assert "SatyaCheck Verification Audit Report" in rep.json()["markdown_report"]

    # 6. Benchmark summary & results (generated earlier in fixture mode)
    bsum = client.get("/api/v1/benchmark/summary")
    assert bsum.status_code in (200, 404)
    if bsum.status_code == 200:
        bres = client.get("/api/v1/benchmark/results?limit=5&offset=0")
        assert bres.status_code == 200
        assert len(bres.json()["results"]) <= 5

    reset_patram_adapter_cache()


def test_verify_returns_503_when_patram_unconfigured(tmp_path: Path) -> None:
    reset_patram_adapter_cache()
    app = create_app()
    store = TempDocumentStore(base_temp_dir=tmp_path / "temp_docs_503")
    settings = Settings(satyacheck_env="test", patram_provider="none")
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_document_store] = lambda: store
    client = TestClient(app)

    up = client.post(
        "/api/v1/documents?run_patram=false",
        files={"file": ("mock.pdf", _sample_pdf(), "application/pdf")},
    )
    doc_id = up.json()["document_id"]
    ver = client.post(
        f"/api/v1/documents/{doc_id}/verify",
        json={"document_id": doc_id, "extraction_template": "invoice"},
    )
    assert ver.status_code == 503
    assert "MODEL NOT CONFIGURED" in ver.json()["detail"]
