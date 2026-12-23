"""Strict Pydantic request/response contracts for /api/v1 endpoints."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.extraction import ExtractedField
from app.schemas.health import ModelAvailabilityState, PatramAdapterHealth
from app.schemas.verification import (
    DecisionOutcome,
    DocumentTrustStatus,
    QualitativeEvidenceStatus,
    RecheckAssessment,
    RuleEvaluation,
    SummaryCounts,
)


class LivenessResponse(BaseModel):
    """Fast liveness check for GET /health."""

    status: Literal["alive"]
    service: str
    version: str


class SystemStatusResponse(BaseModel):
    """Readiness & system status for GET /api/v1/system/status (no secrets)."""

    status: Literal["ready", "degraded"]
    environment: str
    patram: PatramAdapterHealth
    last_benchmark_available: bool
    last_benchmark_run_mode: str | None = None
    last_benchmark_timestamp: str | None = None


class ExtractRequest(BaseModel):
    """Request body for POST /api/v1/documents/{document_id}/extract."""

    question: str | None = Field(default=None, max_length=500)
    extraction_template: Literal["invoice", "form", "custom"] = "invoice"
    selected_fields: list[str] = Field(default_factory=list, max_length=30)


class ExtractResponse(BaseModel):
    """Response body for POST /api/v1/documents/{document_id}/extract."""

    document_id: str
    model_status: ModelAvailabilityState
    extracted_fields: list[ExtractedField] = Field(default_factory=list)
    latency_ms: float


class VerifyRequest(BaseModel):
    """Request body for POST /api/v1/documents/{document_id}/verify."""

    document_id: str
    question: str | None = Field(default=None, max_length=500)
    extraction_template: Literal["invoice", "form", "custom"] = "invoice"
    selected_fields: list[str] = Field(default_factory=list, max_length=30)
    verification_mode: Literal["standard", "strict"] = "standard"


class FieldResult(BaseModel):
    """Per-field verification result returned in VerifyResponse."""

    field_name: str
    original_answer: str | float | int | bool | None = None
    normalized_answer: str | float | int | bool | None = None
    source_page: int | None = None
    evidence_quote: str | None = None
    evidence_status: QualitativeEvidenceStatus
    targeted_recheck: RecheckAssessment
    rule_results: list[RuleEvaluation] = Field(default_factory=list)
    decision: DecisionOutcome
    explanation: str


class ProcessingMetadata(BaseModel):
    """Execution metadata for a verification run."""

    request_id: str
    model_id: str
    provider: str
    verification_mode: Literal["standard", "strict"]
    latency_ms: float
    created_at: datetime


class VerifyResponse(BaseModel):
    """Response body for POST /api/v1/documents/{document_id}/verify & GET /verifications/{id}."""

    verification_id: str
    document_id: str
    model_status: ModelAvailabilityState
    original_extraction: list[ExtractedField] = Field(default_factory=list)
    field_results: list[FieldResult] = Field(default_factory=list)
    overall_decision: DocumentTrustStatus
    summary_counts: SummaryCounts
    rule_evaluations: list[RuleEvaluation] = Field(default_factory=list)
    processing_metadata: ProcessingMetadata


class VerificationReportResponse(BaseModel):
    """Exportable audit report returned by GET /api/v1/verifications/{id}/report."""

    verification_id: str
    document_id: str
    overall_decision: DocumentTrustStatus
    markdown_report: str
    json_payload: VerifyResponse
