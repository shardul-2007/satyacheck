"""Module 5a: Audit Report assembly and in-memory persistence service."""

from __future__ import annotations

import threading
import uuid
from datetime import UTC, datetime

from app.schemas.verification import (
    DocumentTrustStatus,
    FieldAuditEntry,
    PatramRawResponse,
    RuleEvaluation,
    SummaryCounts,
    VerificationAuditReport,
)


class AuditService:
    """Builds and stores complete evidence-backed VerificationAuditReports."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._reports: dict[str, VerificationAuditReport] = {}

    def build_report(
        self,
        *,
        document_id: str,
        model_id: str,
        raw_patram_responses: list[PatramRawResponse],
        rule_evaluations: list[RuleEvaluation],
        fields: list[FieldAuditEntry],
    ) -> VerificationAuditReport:
        """Assemble, summarize, and store a VerificationAuditReport."""
        verified = sum(1 for f in fields if f.decision == "VERIFIED")
        review_required = sum(1 for f in fields if f.decision == "REVIEW_REQUIRED")
        abstain = sum(1 for f in fields if f.decision == "ABSTAIN")

        trust_status: DocumentTrustStatus
        if not fields or abstain == len(fields):
            trust_status = "ABSTAINED_DOCUMENT"
        elif review_required > 0:
            trust_status = "ACTION_REQUIRED"
        elif abstain > 0:
            trust_status = "PASS_WITH_WARNINGS"
        else:
            trust_status = "PASS"

        report = VerificationAuditReport(
            audit_id=str(uuid.uuid4()),
            document_id=document_id,
            created_at=datetime.now(UTC),
            model_id=model_id,
            trust_status=trust_status,
            summary_counts=SummaryCounts(
                verified=verified,
                review_required=review_required,
                abstain=abstain,
            ),
            raw_patram_responses=raw_patram_responses,
            rule_evaluations=rule_evaluations,
            fields=fields,
        )
        with self._lock:
            self._reports[report.audit_id] = report
        return report

    def get_report(self, audit_id: str) -> VerificationAuditReport | None:
        with self._lock:
            return self._reports.get(audit_id)
