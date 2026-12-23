"""Core data contracts for SatyaCheck.

Strictly separates Patram 1.5 model output from SatyaCheck verification output.
"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

ReadabilityStatus = Literal["READABLE", "DEGRADED", "UNREADABLE"]
RiskLevel = Literal["LOW", "MEDIUM", "HIGH"]
EvidenceLocatorStatus = Literal["AVAILABLE", "PARTIAL", "UNAVAILABLE"]
DecisionOutcome = Literal["VERIFIED", "REVIEW_REQUIRED", "ABSTAIN"]
QualitativeEvidenceStatus = Literal[
    "SUFFICIENT", "CONFLICTING", "INSUFFICIENT", "UNAVAILABLE"
]
DocumentTrustStatus = Literal[
    "PASS", "PASS_WITH_WARNINGS", "ACTION_REQUIRED", "ABSTAINED_DOCUMENT"
]
InferenceStatus = Literal["OK", "MODEL_UNAVAILABLE", "NOT_CONFIGURED", "TIMEOUT", "ERROR"]


class PageQualityMetrics(BaseModel):
    """Objective image readability diagnostics for a rendered document page."""

    blur_score: float
    contrast_score: float
    is_low_resolution: bool
    readability_status: ReadabilityStatus


class PageArtifact(BaseModel):
    """Rendered page image metadata."""

    page_number: int = Field(ge=1)
    image_path: str
    image_hash: str = ""
    width_px: int = Field(gt=0)
    height_px: int = Field(gt=0)
    dpi: int = Field(gt=0)
    quality: PageQualityMetrics


class PatramRawResponse(BaseModel):
    """Raw, unverified output from bharatgenai/Patram1.5-7B."""

    request_id: str
    model_id: str
    provider: Literal["none", "vllm", "transformers"]
    status: InferenceStatus
    raw_text: str | None = None
    latency_ms: float | None = None
    error_detail: str | None = None


class EvidenceAssessment(BaseModel):
    """Module 1: Evidence validation output for a single extracted field."""

    field_name: str
    source_page: int | None = None
    page_exists: bool
    evidence_quote: str | None = None
    quote_present: bool
    answer_supported_by_quote: bool
    evidence_missing: bool
    conflicting_evidence: bool
    unsupported_transformation: bool
    original_value: str | float | int | bool | None = None
    normalized_value: str | float | int | bool | None = None
    locator_status: EvidenceLocatorStatus
    is_self_reported_only: bool = True
    notes: list[str] = Field(default_factory=list)


class RecheckAssessment(BaseModel):
    """Module 2: Targeted consistency recheck output (not independent ground truth)."""

    field_name: str
    is_high_risk: bool
    executed: bool
    scoped_prompt: str | None = None
    recheck_value: str | float | int | bool | None = None
    recheck_normalized_value: str | float | int | bool | None = None
    recheck_abstained: bool = False
    agrees_with_primary: bool | None = None
    check_nature: Literal["consistency_check_same_model", "not_executed"] = (
        "not_executed"
    )
    raw_response: PatramRawResponse | None = None
    notes: str | None = None


class RuleEvaluation(BaseModel):
    """Module 3: Deterministic rule evaluation with explicit preconditions."""

    rule_id: str
    rule_name: str
    input_fields: list[str]
    preconditions: str
    calculation: str
    expected_result: str | float | None = None
    actual_result: str | float | None = None
    tolerance: float | None = None
    status: Literal["PASS", "FAIL", "NOT_APPLICABLE"]
    explanation: str


class VerificationSignals(BaseModel):
    """Structured summary of all signals fed into the DecisionEngine."""

    page_readable: bool
    model_abstained: bool
    ambiguity_flagged: bool
    evidence_sufficient: bool
    recheck_consistent: bool | None = None
    all_applicable_rules_passed: bool
    has_rule_failure: bool
    has_conflict: bool


class FieldAuditEntry(BaseModel):
    """Module 5: Complete audit trail for a single field."""

    field_name: str
    original_patram_value: str | float | int | bool | None = None
    original_normalized_value: str | float | int | bool | None = None
    targeted_recheck: RecheckAssessment
    evidence: EvidenceAssessment
    rule_results: list[RuleEvaluation] = Field(default_factory=list)
    signals: VerificationSignals
    decision: DecisionOutcome
    qualitative_evidence_status: QualitativeEvidenceStatus
    decision_explanation: str


class SummaryCounts(BaseModel):
    """Counts of field decisions in an audit report."""

    verified: int = 0
    review_required: int = 0
    abstain: int = 0


class VerificationAuditReport(BaseModel):
    """Complete evidence-backed audit report separating Patram output and verification."""

    audit_id: str
    document_id: str
    created_at: datetime
    model_id: str
    trust_status: DocumentTrustStatus
    summary_counts: SummaryCounts
    raw_patram_responses: list[PatramRawResponse] = Field(default_factory=list)
    rule_evaluations: list[RuleEvaluation] = Field(default_factory=list)
    fields: list[FieldAuditEntry] = Field(default_factory=list)
