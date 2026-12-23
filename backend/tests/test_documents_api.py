"""Comprehensive tests for /api/v1/documents ingestion, retrieval, preview, and deletion."""

from pathlib import Path

import fitz
import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import create_app
from app.services.document_store import TempDocumentStore, get_document_store
from app.services.patram_client import reset_patram_adapter_cache


def _build_pdf_bytes(page_count: int = 2, *, encrypt_password: str | None = None) -> bytes:
    doc = fitz.open()
    for i in range(page_count):
        page = doc.new_page(width=600, height=800)
        page.insert_text((50, 60), f"Synthetic Test Document - Page {i + 1}")
    if encrypt_password:
        perm = int(fitz.PDF_PERM_PRINT)
        data = doc.tobytes(
            encryption=fitz.PDF_ENCRYPT_AES_256,
            owner_pw=encrypt_password,
            user_pw=encrypt_password,
            permissions=perm,
        )
    else:
        data = doc.tobytes()
    doc.close()
    return bytes(data)


@pytest.fixture
def test_client(tmp_path: Path) -> TestClient:
    reset_patram_adapter_cache()
    app = create_app()
    store = TempDocumentStore(base_temp_dir=tmp_path / "satya_temp")
    test_settings = Settings(
        satyacheck_env="test",
        patram_provider="none",
        max_upload_mb=1,
        max_pages=3,
        render_dpi=100,
    )
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_document_store] = lambda: store
    return TestClient(app)


def test_valid_pdf_lifecycle_and_temp_cleanup(
    test_client: TestClient, tmp_path: Path
) -> None:
    pdf_bytes = _build_pdf_bytes(page_count=2)
    resp = test_client.post(
        "/api/v1/documents",
        files={"file": ("synthetic_invoice.pdf", pdf_bytes, "application/pdf")},
    )
    assert resp.status_code == 201
    doc = resp.json()
    assert doc["original_filename"] == "synthetic_invoice.pdf"
    assert doc["file_type"] == "pdf"
    assert doc["page_count"] == 2
    assert len(doc["file_sha256"]) == 64
    assert doc["processing_status"] == "PATRAM_UNAVAILABLE"
    assert [p["page_number"] for p in doc["pages"]] == [1, 2]
    for p in doc["pages"]:
        assert len(p["image_hash"]) == 64
        assert p["image_dimensions"]["width"] > 0
        assert p["image_dimensions"]["height"] > 0
        assert p["render_status"] == "RENDERED"

    doc_id = doc["document_id"]
    get_resp = test_client.get(f"/api/v1/documents/{doc_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["document_id"] == doc_id

    page_resp = test_client.get(doc["pages"][0]["preview_url"])
    assert page_resp.status_code == 200
    assert page_resp.headers["content-type"] == "image/png"

    # Confirm temp files exist under tmp_path/satya_temp (outside public/)
    temp_root = tmp_path / "satya_temp"
    assert any(temp_root.iterdir())

    del_resp = test_client.delete(f"/api/v1/documents/{doc_id}")
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True
    assert list(temp_root.iterdir()) == []
    assert test_client.get(f"/api/v1/documents/{doc_id}").status_code == 404


def test_valid_pdf_preserves_page_relationship_with_patram(tmp_path: Path) -> None:
    from app.services import patram_client
    from app.services.providers import VLLMProvider

    reset_patram_adapter_cache()
    app = create_app()
    store = TempDocumentStore(base_temp_dir=tmp_path / "satya_temp_patram")
    test_settings = Settings(
        satyacheck_env="test",
        patram_provider="vllm",
        max_pages=3,
        render_dpi=100,
    )

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/models"):
            return httpx.Response(200, json={"data": [{"id": "bharatgenai/Patram1.5-7B"}]})
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": (
                                '{"page_number": 1, "document_type": "invoice", '
                                '"detected_languages": ["en"], "summary": "Page ok", '
                                '"raw_text_blocks": ["Synthetic"], "ambiguity_flags": [], '
                                '"model_abstained": false}'
                            )
                        }
                    }
                ]
            },
        )

    mock_provider = VLLMProvider(
        model_id="bharatgenai/Patram1.5-7B",
        base_url="http://localhost:8001/v1",
        transport=httpx.MockTransport(handler),
    )
    patram_client._CACHED_ADAPTER = mock_provider
    patram_client._CACHED_KEY = (
        test_settings.patram_provider,
        test_settings.patram_model_id,
        test_settings.patram_vllm_base_url,
        test_settings.patram_vllm_model_name,
        test_settings.patram_device,
        test_settings.patram_torch_dtype,
    )

    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_document_store] = lambda: store
    client = TestClient(app)

    resp = client.post(
        "/api/v1/documents",
        files={"file": ("doc.pdf", _build_pdf_bytes(page_count=2), "application/pdf")},
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["processing_status"] == "PATRAM_COMPLETE"
    assert [e["page_number"] for e in body["patram_extractions"]] == [1, 2]
    reset_patram_adapter_cache()


def test_invalid_malformed_pdf_rejected(test_client: TestClient) -> None:
    resp = test_client.post(
        "/api/v1/documents",
        files={"file": ("broken.pdf", b"%PDF-1.4\ncorrupted_bytes", "application/pdf")},
    )
    assert resp.status_code == 422
    assert "Malformed PDF" in resp.json()["detail"]


def test_password_protected_pdf_rejected(test_client: TestClient) -> None:
    locked_pdf = _build_pdf_bytes(page_count=1, encrypt_password="secret")
    resp = test_client.post(
        "/api/v1/documents",
        files={"file": ("locked.pdf", locked_pdf, "application/pdf")},
    )
    assert resp.status_code == 422
    assert "Password-protected PDFs are not supported" in resp.json()["detail"]


def test_oversized_file_rejected(test_client: TestClient) -> None:
    # max_upload_mb=1 in fixture -> 1.5 MB fails
    oversized = b"\x89PNG\r\n\x1a\n" + (b"0" * (1_500_000))
    resp = test_client.post(
        "/api/v1/documents",
        files={"file": ("huge.png", oversized, "image/png")},
    )
    assert resp.status_code == 413
    assert "exceeds limit" in resp.json()["detail"]


def test_unsupported_extension_rejected(test_client: TestClient) -> None:
    resp = test_client.post(
        "/api/v1/documents",
        files={"file": ("script.txt", b"hello world", "text/plain")},
    )
    assert resp.status_code == 422
    assert "Unsupported file extension" in resp.json()["detail"]


def test_corrupt_image_rejected(test_client: TestClient) -> None:
    corrupt_png = b"\x89PNG\r\n\x1a\nNOT_A_VALID_PNG_STREAM"
    resp = test_client.post(
        "/api/v1/documents",
        files={"file": ("corrupt.png", corrupt_png, "image/png")},
    )
    assert resp.status_code == 422
    assert "Malformed or oversized image" in resp.json()["detail"]


def test_page_limit_violation_rejected(test_client: TestClient) -> None:
    # max_pages=3 in fixture -> 4 pages fails
    four_pages = _build_pdf_bytes(page_count=4)
    resp = test_client.post(
        "/api/v1/documents",
        files={"file": ("too_many.pdf", four_pages, "application/pdf")},
    )
    assert resp.status_code == 422
    assert "exceeds limit" in resp.json()["detail"]
