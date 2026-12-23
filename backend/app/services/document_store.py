"""Temporary document storage and ingestion orchestration.

MVP Note:
- Uses local temporary storage outside the public web directory.
- In-memory index and temp directories are NOT durable across server restarts.
- Raw uploads are deleted immediately after page rendering; rendered page PNGs
  are deleted on DELETE /api/v1/documents/{document_id} or retention expiry.
"""

from __future__ import annotations

import shutil
import tempfile
import threading
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.schemas.verification import PageArtifact

from app.config import Settings
from app.schemas.document import (
    Document,
    DocumentProcessingStatus,
    ImageDimensions,
    Page,
    SupportedFileType,
)
from app.schemas.extraction import PageUnderstandingResult
from app.services.document_processor import DocumentProcessor
from app.services.patram_client import PatramClient
from app.services.providers.base import PatramAdapter
from app.utils.file_safety import (
    FileSafetyError,
    compute_sha256,
    resolve_safe_path,
    validate_upload_bytes,
)


@dataclass
class _StoredDocumentRecord:
    document: Document
    workspace_dir: Path
    page_paths: dict[int, Path]


class TempDocumentStore:
    """Thread-safe temporary document store with retention cleanup."""

    def __init__(self, base_temp_dir: Path | None = None) -> None:
        self._base_dir = base_temp_dir or (Path(tempfile.gettempdir()) / "satyacheck_docs")
        self._lock = threading.Lock()
        self._records: dict[str, _StoredDocumentRecord] = {}

    def cleanup_expired(self, retention_seconds: int) -> int:
        """Delete temporary workspaces older than retention_seconds."""
        cutoff = datetime.now(UTC) - timedelta(seconds=retention_seconds)
        removed = 0
        with self._lock:
            expired_ids = [
                doc_id
                for doc_id, rec in self._records.items()
                if rec.document.created_at < cutoff
            ]
            for doc_id in expired_ids:
                rec = self._records.pop(doc_id)
                shutil.rmtree(rec.workspace_dir, ignore_errors=True)
                removed += 1
        return removed

    def ingest(
        self,
        *,
        filename: str,
        data: bytes,
        settings: Settings,
        patram_adapter: PatramAdapter,
        run_patram: bool = True,
    ) -> Document:
        """Validate, render, optionally run Patram 1.5, and store page references."""
        self.cleanup_expired(settings.document_retention_seconds)

        safe_name, _mime = validate_upload_bytes(
            filename, data, max_upload_mb=settings.max_upload_mb
        )
        file_ext = Path(safe_name).suffix.lower().lstrip(".")
        file_type: SupportedFileType = file_ext  # type: ignore[assignment]
        file_sha256 = compute_sha256(data)
        document_id = str(uuid.uuid4())

        self._base_dir.mkdir(parents=True, exist_ok=True)
        workspace_dir = Path(
            tempfile.mkdtemp(prefix=f"doc_{document_id[:8]}_", dir=str(self._base_dir))
        )
        raw_upload_path = resolve_safe_path(workspace_dir, safe_name)
        pages_dir = workspace_dir / "pages"

        try:
            raw_upload_path.write_bytes(data)

            processor = DocumentProcessor(
                max_pages=settings.max_pages,
                dpi=settings.render_dpi,
                max_image_dimension=settings.max_image_dimension,
                max_image_pixels=settings.max_image_pixels,
            )
            artifacts = processor.process(raw_upload_path, pages_dir)
        except Exception:
            shutil.rmtree(workspace_dir, ignore_errors=True)
            raise
        finally:
            # Remove raw uploaded file immediately unless persistence is explicitly enabled
            if not settings.persist_uploads and raw_upload_path.exists():
                try:
                    raw_upload_path.unlink(missing_ok=True)
                except OSError:
                    pass

        pages: list[Page] = []
        page_paths: dict[int, Path] = {}
        for art in artifacts:
            page_paths[art.page_number] = Path(art.image_path)
            pages.append(
                Page(
                    page_number=art.page_number,
                    image_hash=art.image_hash,
                    image_dimensions=ImageDimensions(
                        width=art.width_px, height=art.height_px
                    ),
                    render_status="RENDERED",
                    quality=art.quality,
                    preview_url=f"/api/v1/documents/{document_id}/pages/{art.page_number}",
                )
            )

        patram_extractions: list[PageUnderstandingResult] = []
        processing_status: DocumentProcessingStatus = "RENDERED"
        patram_note: str | None = None

        if run_patram:
            health = patram_adapter.health()
            if health.availability_state == "REAL MODEL AVAILABLE":
                client = PatramClient(patram_adapter)
                for art in artifacts:
                    res = client.understand_page(Path(art.image_path), art.page_number)
                    patram_extractions.append(res)
                processing_status = "PATRAM_COMPLETE"
            else:
                processing_status = "PATRAM_UNAVAILABLE"
                patram_note = f"{health.availability_state}: {health.detail}"

        document = Document(
            document_id=document_id,
            original_filename=safe_name,
            file_type=file_type,
            page_count=len(pages),
            file_sha256=file_sha256,
            created_at=datetime.now(UTC),
            processing_status=processing_status,
            pages=pages,
            patram_extractions=patram_extractions,
            patram_note=patram_note,
        )

        with self._lock:
            self._records[document_id] = _StoredDocumentRecord(
                document=document,
                workspace_dir=workspace_dir,
                page_paths=page_paths,
            )

        return document

    def get(self, document_id: str) -> Document | None:
        with self._lock:
            rec = self._records.get(document_id)
            return rec.document if rec else None

    def get_page_image_path(self, document_id: str, page_number: int) -> Path | None:
        with self._lock:
            rec = self._records.get(document_id)
            if not rec:
                return None
            path = rec.page_paths.get(page_number)
            if (
                path
                and path.exists()
                and path.resolve().is_relative_to(rec.workspace_dir.resolve())
            ):
                return path
            return None

    def get_workspace_dir(self, document_id: str) -> Path | None:
        with self._lock:
            rec = self._records.get(document_id)
            return rec.workspace_dir if rec else None

    def get_page_artifacts(self, document_id: str) -> list[PageArtifact] | None:
        from app.schemas.verification import PageArtifact, PageQualityMetrics

        with self._lock:
            rec = self._records.get(document_id)
            if not rec:
                return None
            artifacts: list[PageArtifact] = []
            for p in rec.document.pages:
                path = rec.page_paths.get(p.page_number)
                if path is None:
                    continue
                quality = p.quality or PageQualityMetrics(
                    blur_score=100.0,
                    contrast_score=30.0,
                    is_low_resolution=False,
                    readability_status="READABLE",
                )
                artifacts.append(
                    PageArtifact(
                        page_number=p.page_number,
                        image_path=str(path),
                        image_hash=p.image_hash,
                        width_px=p.image_dimensions.width,
                        height_px=p.image_dimensions.height,
                        dpi=200,
                        quality=quality,
                    )
                )
            return artifacts

    def delete(self, document_id: str) -> bool:
        with self._lock:
            rec = self._records.pop(document_id, None)
        if rec is None:
            return False
        shutil.rmtree(rec.workspace_dir, ignore_errors=True)
        return True

    def clear_all(self) -> None:
        """Remove all stored documents and temp directories (for tests)."""
        with self._lock:
            records = list(self._records.values())
            self._records.clear()
        for rec in records:
            shutil.rmtree(rec.workspace_dir, ignore_errors=True)


_DEFAULT_STORE = TempDocumentStore()


def get_document_store() -> TempDocumentStore:
    """Return the singleton temporary document store."""
    return _DEFAULT_STORE


__all__ = ["FileSafetyError", "TempDocumentStore", "get_document_store"]
