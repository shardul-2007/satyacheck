"""Dataset and evaluation case schemas for the SatyaCheck Silent Error Challenge."""

from typing import Literal

from pydantic import BaseModel, Field

CategoryName = Literal[
    "clean_correct",
    "incorrect_digit_or_amount",
    "missing_information",
    "blurred_or_unreadable",
    "conflicting_dates",
    "table_row_association_error",
    "arithmetic_inconsistency",
    "wrong_unit_or_normalized_value",
    "duplicate_labels_ambiguous",
    "conflicting_evidence_across_pages",
]

ExpectedDecision = Literal["VERIFIED", "REVIEW_REQUIRED", "ABSTAIN"]
Difficulty = Literal["easy", "medium", "hard"]


class EvaluationCase(BaseModel):
    """A single labelled field-level evaluation case."""

    case_id: str
    document_id: str
    category: CategoryName
    page_number: int = Field(ge=1)
    field_name: str
    ground_truth_value: str | float | None
    mutation_type: str
    expected_decision: ExpectedDecision
    expected_evidence: str | None
    difficulty: Difficulty
    source_document_hash: str


class SyntheticDocumentPackage(BaseModel):
    """A synthetic document package (1+ rendered page PNGs) and its cases."""

    document_id: str
    category: CategoryName
    base_document_id: str
    mutation_type: str
    page_paths: list[str]
    source_document_hash: str
    cases: list[EvaluationCase] = Field(default_factory=list)


class BenchmarkManifest(BaseModel):
    """Top-level manifest for the generated Silent Error Challenge dataset."""

    dataset_version: str
    generated_at: str
    total_documents: int
    total_cases: int
    categories: dict[str, int]
    documents: list[SyntheticDocumentPackage] = Field(default_factory=list)
