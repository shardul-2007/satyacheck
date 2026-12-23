"""Tests for inference safety, file validation, PDF rendering, and temp cleanup."""

from pathlib import Path

import fitz
import pytest
from PIL import Image, ImageDraw

from app.services.document_processor import DocumentProcessor
from app.utils.file_safety import (
    FileSafetyError,
    managed_upload_workspace,
    resolve_safe_path,
    sanitize_filename,
    validate_upload_bytes,
)


def test_path_traversal_and_remote_urls_rejected(tmp_path: Path) -> None:
    with pytest.raises(FileSafetyError):
        sanitize_filename("https://evil.example.com/doc.pdf")
    with pytest.raises(FileSafetyError):
        resolve_safe_path(tmp_path, "../../etc/passwd")


def test_magic_bytes_and_size_validation() -> None:
    with pytest.raises(FileSafetyError):
        validate_upload_bytes("fake.pdf", b"not actually a pdf")
    with pytest.raises(FileSafetyError):
        validate_upload_bytes("huge.png", b"\x89PNG\r\n\x1a\n" + b"0" * 2048, max_upload_mb=0)

    name, mime = validate_upload_bytes("my invoice (1).png", b"\x89PNG\r\n\x1a\n1234")
    assert name == "my_invoice_1_.png"
    assert mime == "image/png"


def test_pdf_rendering_and_max_pages_enforced(tmp_path: Path) -> None:
    pdf_path = tmp_path / "sample.pdf"
    doc = fitz.open()
    for i in range(3):
        page = doc.new_page(width=600, height=800)
        page.insert_text((50, 50), f"Synthetic Page {i + 1}")
    doc.save(str(pdf_path))
    doc.close()

    processor = DocumentProcessor(max_pages=2, dpi=100)
    with pytest.raises(FileSafetyError, match="exceeds limit"):
        processor.process(pdf_path, tmp_path / "out_fail")

    ok_processor = DocumentProcessor(max_pages=5, dpi=100)
    pages = ok_processor.process(pdf_path, tmp_path / "out_ok")
    assert len(pages) == 3
    assert pages[0].page_number == 1
    assert Path(pages[0].image_path).exists()


def test_oversized_image_downscaled_and_temp_workspace_cleaned(tmp_path: Path) -> None:
    img_path = tmp_path / "big.png"
    img = Image.new("RGB", (3000, 1500), color="white")
    ImageDraw.Draw(img).text((100, 100), "SYNTHETIC TEXT", fill="black")
    img.save(img_path, format="PNG")

    processor = DocumentProcessor(max_image_dimension=1024)
    pages = processor.process(img_path, tmp_path / "out")
    assert len(pages) == 1
    assert max(pages[0].width_px, pages[0].height_px) <= 1024

    created_ws: Path
    with managed_upload_workspace(persist=False) as ws:
        created_ws = ws
        (ws / "temp.png").write_bytes(b"123")
        assert created_ws.exists()
    assert not created_ws.exists()
