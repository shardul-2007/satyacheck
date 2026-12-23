"""Extraction schemas for BharatGen Patram 1.5 operations.

Separates raw model responses from parsed candidate fields and never fabricates
bounding boxes or evidence locators.
"""

from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.verification import EvidenceLocatorStatus, PatramRawResponse

ExtractedDataType = Literal[
    "string",
    "number",
    "currency",
    "date",
    "identifier",
    "boolean",
    "unknown",
]

ExtractionMethod = Literal[
    "patram_structured",
    "patram_qa",
    "patram_recheck",
    "patram_page_ocr",
]


class ExtractedField(BaseModel):
    """A single field extracted by Patram 1.5 with explicit provenance & abstention."""

    field_name: str
    value: str | float | int | bool | None = None
    normalized_value: str | float | int | bool | None = None
    data_type: ExtractedDataType = "unknown"
    source_page: int | None = Field(default=None, ge=1)
    evidence_quote: str | None = None
    evidence_status: EvidenceLocatorStatus = "UNAVAILABLE"
    model_abstained: bool = False
    ambiguity_flag: bool = False
    ambiguity_reason: str | None = None
    extraction_method: ExtractionMethod
    bounding_box: list[float] | None = Field(
        default=None,
        description="Normalized [x1, y1, x2, y2] only if genuinely provided; never fabricated.",
    )


class PageUnderstandingResult(BaseModel):
    """Result of Patram 1.5 document page understanding."""

    page_number: int = Field(ge=1)
    document_type: str | None = None
    detected_languages: list[str] = Field(default_factory=list)
    summary: str | None = None
    raw_text_blocks: list[str] = Field(default_factory=list)
    ambiguity_flags: list[str] = Field(default_factory=list)
    model_abstained: bool = False
    raw_response: PatramRawResponse


class QuestionAnswerResult(BaseModel):
    """Result of Patram 1.5 visual question answering on a document page."""

    question: str
    answer_field: ExtractedField
    raw_response: PatramRawResponse


class StructuredExtractionResult(BaseModel):
    """Result of Patram 1.5 structured field extraction."""

    page_number: int = Field(ge=1)
    fields: list[ExtractedField] = Field(default_factory=list)
    parse_error: str | None = None
    raw_response: PatramRawResponse


class TargetedFieldRecheckResult(BaseModel):
    """Result of an independent targeted Patram 1.5 recheck on a specific field."""

    field_name: str
    primary_value: str | float | int | bool | None = None
    recheck_field: ExtractedField
    agrees_with_primary: bool | None = None
    raw_response: PatramRawResponse
