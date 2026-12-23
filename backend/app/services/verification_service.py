"""End-to-end verification orchestrator combining all 5 SatyaCheck modules."""

from __future__ import annotations

from collections.abc import Sequence

from app.schemas.extraction import ExtractedField
from app.schemas.verification import (
    FieldAuditEntry,
    PageArtifact,
    PatramRawResponse,
    VerificationAuditReport,
)
from app.services.audit_service import AuditService
from app.services.decision_engine import DecisionEngine
from app.services.evidence_service import EvidenceService
from app.services.providers.base import PatramAdapter
from app.services.rule_engine import RuleEngine
from app.services.targeted_recheck import TargetedRecheckService


class VerificationService:
    """Coordinates evidence validation, targeted recheck, rules, and decision policy."""

    def __init__(
        self,
        *,
        adapter: PatramAdapter,
        evidence_service: EvidenceService | None = None,
        recheck_service: TargetedRecheckService | None = None,
        rule_engine: RuleEngine | None = None,
        decision_engine: DecisionEngine | None = None,
        audit_service: AuditService | None = None,
    ) -> None:
        self.evidence_service = evidence_service or EvidenceService()
        self.recheck_service = recheck_service or TargetedRecheckService(adapter)
        self.rule_engine = rule_engine or RuleEngine()
        self.decision_engine = decision_engine or DecisionEngine()
        self.audit_service = audit_service or AuditService()

    def verify_fields(
        self,
        *,
        document_id: str,
        model_id: str,
        fields: Sequence[ExtractedField],
        pages: list[PageArtifact],
        raw_patram_responses: list[PatramRawResponse] | None = None,
    ) -> VerificationAuditReport:
        """Run full verification pipeline across extracted fields and assemble AuditReport."""
        page_map = {p.page_number: p for p in pages}
        all_rules = self.rule_engine.evaluate(fields)

        audit_entries: list[FieldAuditEntry] = []
        for field in fields:
            evidence = self.evidence_service.validate(field, pages)
            recheck = self.recheck_service.recheck(field, pages)

            field_rules = [
                r
                for r in all_rules
                if field.field_name in r.input_fields
                or (
                    field.field_name == "total_amount"
                    and "grand_total" in r.input_fields
                )
            ]
            page_art = (
                page_map.get(field.source_page)
                if field.source_page is not None
                else None
            )
            entry = self.decision_engine.decide(
                field=field,
                evidence=evidence,
                recheck=recheck,
                field_rules=field_rules,
                page_quality=page_art.quality if page_art else None,
            )
            audit_entries.append(entry)

        return self.audit_service.build_report(
            document_id=document_id,
            model_id=model_id,
            raw_patram_responses=list(raw_patram_responses or []),
            rule_evaluations=all_rules,
            fields=audit_entries,
        )
