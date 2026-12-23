"""Document ingestion, PDF/image page rendering, and readability diagnostics."""

from __future__ import annotations

from pathlib import Path

import fitz  # PyMuPDF
from PIL import Image, ImageFilter, ImageStat, UnidentifiedImageError

from app.schemas.verification import PageArtifact, PageQualityMetrics, ReadabilityStatus
from app.utils.file_safety import (
    FileSafetyError,
    compute_sha256,
    detect_magic_mime,
    resolve_safe_path,
)


class DocumentProcessor:
    """Safely renders PDFs/images into bounded PNGs and computes quality metrics."""

    def __init__(
        self,
        *,
        max_pages: int = 20,
        dpi: int = 200,
        max_image_dimension: int = 2048,
        max_image_pixels: int = 16_000_000,
    ) -> None:
        self.max_pages = max_pages
        self.dpi = dpi
        self.max_image_dimension = max_image_dimension
        self.max_image_pixels = max_image_pixels

    @staticmethod
    def assess_quality(image: Image.Image) -> PageQualityMetrics:
        """Compute objective sharpness, contrast, and resolution diagnostics."""
        gray = image.convert("L")
        contrast_score = float(ImageStat.Stat(gray).stddev[0])

        # Edge-energy proxy using 3x3 Laplacian-style kernel
        laplacian = gray.filter(
            ImageFilter.Kernel(
                size=(3, 3),
                kernel=[0, 1, 0, 1, -4, 1, 0, 1, 0],
                scale=1,
                offset=128,
            )
        )
        blur_score = float(ImageStat.Stat(laplacian).var[0])

        w, h = image.size
        is_low_res = w < 400 or h < 400

        readability: ReadabilityStatus
        if blur_score < 12.0 or contrast_score < 8.0:
            readability = "UNREADABLE"
        elif is_low_res or blur_score < 35.0 or contrast_score < 18.0:
            readability = "DEGRADED"
        else:
            readability = "READABLE"

        return PageQualityMetrics(
            blur_score=round(blur_score, 2),
            contrast_score=round(contrast_score, 2),
            is_low_resolution=is_low_res,
            readability_status=readability,
        )

    def _normalize_and_save(
        self, image: Image.Image, output_path: Path, page_number: int
    ) -> PageArtifact:
        w, h = image.size
        if w * h > self.max_image_pixels:
            raise FileSafetyError(
                f"Page {page_number} pixel count ({w * h}) exceeds limit ({self.max_image_pixels})."
            )

        rgb = image.convert("RGB")
        if max(rgb.size) > self.max_image_dimension:
            rgb.thumbnail(
                (self.max_image_dimension, self.max_image_dimension),
                Image.Resampling.LANCZOS,
            )

        rgb.save(output_path, format="PNG", optimize=True)
        quality = self.assess_quality(rgb)
        return PageArtifact(
            page_number=page_number,
            image_path=str(output_path),
            image_hash=compute_sha256(output_path.read_bytes()),
            width_px=rgb.width,
            height_px=rgb.height,
            dpi=self.dpi,
            quality=quality,
        )

    def process(self, file_path: Path, output_dir: Path) -> list[PageArtifact]:
        """Render document pages safely into PNGs inside output_dir."""
        if not file_path.exists() or not file_path.is_file():
            raise FileSafetyError("Input document file does not exist.")

        output_dir.mkdir(parents=True, exist_ok=True)
        header = file_path.read_bytes()[:16]
        mime = detect_magic_mime(header)
        if mime is None:
            raise FileSafetyError("Malformed or unsupported file content.")

        if mime == "application/pdf":
            return self._process_pdf(file_path, output_dir)
        return self._process_raster(file_path, output_dir)

    def _process_pdf(self, pdf_path: Path, output_dir: Path) -> list[PageArtifact]:
        try:
            doc = fitz.open(str(pdf_path))
        except Exception as exc:
            raise FileSafetyError(f"Malformed PDF: {exc}") from exc

        try:
            if doc.is_encrypted or doc.needs_pass:
                raise FileSafetyError(
                    "Password-protected PDFs are not supported. Upload an unlocked PDF."
                )
            if doc.page_count == 0:
                raise FileSafetyError("PDF contains zero pages.")
            if doc.page_count > self.max_pages:
                raise FileSafetyError(
                    f"PDF page count ({doc.page_count}) exceeds limit ({self.max_pages})."
                )

            zoom = self.dpi / 72.0
            matrix = fitz.Matrix(zoom, zoom)
            artifacts: list[PageArtifact] = []
            for idx in range(doc.page_count):
                page = doc.load_page(idx)
                pix = page.get_pixmap(matrix=matrix, alpha=False)
                img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
                out_path = resolve_safe_path(output_dir, f"page_{idx + 1:03d}.png")
                artifacts.append(self._normalize_and_save(img, out_path, idx + 1))
            return artifacts
        finally:
            doc.close()

    def _process_raster(self, image_path: Path, output_dir: Path) -> list[PageArtifact]:
        prev_limit = Image.MAX_IMAGE_PIXELS
        Image.MAX_IMAGE_PIXELS = self.max_image_pixels
        try:
            with Image.open(image_path) as img:
                img.load()
                out_path = resolve_safe_path(output_dir, "page_001.png")
                return [self._normalize_and_save(img, out_path, 1)]
        except (UnidentifiedImageError, Image.DecompressionBombError, OSError) as exc:
            raise FileSafetyError(f"Malformed or oversized image: {exc}") from exc
        finally:
            Image.MAX_IMAGE_PIXELS = prev_limit
