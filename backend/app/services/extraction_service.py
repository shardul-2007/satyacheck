"""Primary Patram 1.5 structured extraction service."""

from collections.abc import Sequence
from pathlib import Path

from app.schemas.extraction import StructuredExtractionResult
from app.schemas.verification import PageArtifact
from app.services.patram_client import PatramClient
from app.services.providers.base import PatramAdapter


class ExtractionService:
    """Runs primary Patram 1.5 structured extraction across document page images."""

    def __init__(self, adapter: PatramAdapter) -> None:
        self.client = PatramClient(adapter)

    def extract(
        self, pages: list[PageArtifact], fields: Sequence[str]
    ) -> list[StructuredExtractionResult]:
        """Extract candidate fields and raw model outputs from each page image."""
        return [
            self.client.extract_structured_fields(
                Path(page.image_path), fields, page_number=page.page_number
            )
            for page in pages
        ]
