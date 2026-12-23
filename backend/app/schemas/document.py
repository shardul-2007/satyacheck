"""Document and Page schemas for the SatyaCheck ingestion pipeline.

Note: MVP uses temporary local storage outside the public web directory;
stored documents and rendered pages are not durable across server restarts.
"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.extraction import PageUnderstandingResult
from app.schemas.verification import PageQualityMetrics

SupportedFileType = Literal["pdf", "png", "jpg", "jpeg"]
DocumentProcessingStatus = Literal[
    "PENDING",
    "RENDERED",
    "PATRAM_COMPLETE",
    "PATRAM_UNAVAILABLE",
    "FAILED",
]
PageRenderStatus = Literal["RENDERED", "FAILED"]


class ImageDimensions(BaseModel):
    """Pixel dimensions of a rendered document page."""

    width: int = Field(gt=0)
    height: int = Field(gt=0)


class Page(BaseModel):
    """Traceable rendered page artifact linked to its source document."""

    page_number: int = Field(ge=1)
    image_hash: str
    image_dimensions: ImageDimensions
    render_status: PageRenderStatus
    quality: PageQualityMetrics | None = None
    preview_url: str


class Document(BaseModel):
    """Ingested document metadata, rendered pages, and page-linked Patram results."""

    document_id: str
    original_filename: str
    file_type: SupportedFileType
    page_count: int = Field(ge=1)
    file_sha256: str
    created_at: datetime
    processing_status: DocumentProcessingStatus
    pages: list[Page] = Field(default_factory=list)
    patram_extractions: list[PageUnderstandingResult] = Field(default_factory=list)
    patram_note: str | None = None


class DocumentDeleteResponse(BaseModel):
    """Confirmation returned when temporary document artifacts are deleted."""

    document_id: str
    deleted: bool
    detail: str
