"""Module 4: Decision Engine.

Produces one of three explicit outcomes: VERIFIED, REVIEW_REQUIRED, ABSTAIN.
Never calculates a fake probability; uses qualitative evidence_status derived
from documented validation signals.
"""

from __future__ import annotations

from app.schemas.extraction import ExtractedField
from app.schemas.verification import (
    DecisionOutcome,
    EvidenceAssessment,
    FieldAuditEntry,
    PageQualityMetrics,
    QualitativeEvidenceStatus,
    RecheckAssessment,
    RuleEvaluation,
    VerificationSignals,
)


class DecisionEngine:
    """Evaluates all verification signals to assign VERIFIED, REVIEW_REQUIRED, or ABSTAIN."""

    def decide(
        self,
        *,
        field: ExtractedField,
        evidence: EvidenceAssessment,
        recheck: RecheckAssessment,
        field_rules: list[RuleEvaluation],
        page_quality: PageQualityMetrics | None = None,
    ) -> FieldAuditEntry:
        """Apply SatyaCheck's decision policy and preserve full audit signals."""
        page_readable = (
            page_quality.readability_status != "UNREADABLE"
            if page_quality is not None
            else True
        )
        has_rule_failure = any(r.status == "FAIL" for r in field_rules)
        all_applicable_passed = all(
            r.status == "PASS" for r in field_rules if r.status != "NOT_APPLICABLE"
        )
        recheck_consistent: bool | None = (
            recheck.agrees_with_primary if recheck.executed else None
        )
        evidence_sufficient = (
            evidence.page_exists
            and evidence.quote_present
            and evidence.answer_supported_by_quote
            and not evidence.unsupported_transformation
            and not evidence.conflicting_evidence
        )
        has_conflict = (
            evidence.conflicting_evidence
            or evidence.unsupported_transformation
            or has_rule_failure
            or (recheck.executed and recheck.agrees_with_primary is False)
        )

        signals = VerificationSignals(
            page_readable=page_readable,
            model_abstained=field.model_abstained,
            ambiguity_flagged=field.ambiguity_flag,
            evidence_sufficient=evidence_sufficient,
            recheck_consistent=recheck_consistent,
            all_applicable_rules_passed=all_applicable_passed,
            has_rule_failure=has_rule_failure,
            has_conflict=has_conflict,
        )

        decision, qual_status, explanation = self._resolve_outcome(
            field=field,
            evidence=evidence,
            recheck=recheck,
            field_rules=field_rules,
            signals=signals,
        )

        return FieldAuditEntry(
            field_name=field.field_name,
            original_patram_value=field.value,
            original_normalized_value=field.normalized_value,
            targeted_recheck=recheck,
            evidence=evidence,
            rule_results=field_rules,
            signals=signals,
            decision=decision,
            qualitative_evidence_status=qual_status,
            decision_explanation=explanation,
        )

    @staticmethod
    def _resolve_outcome(
        *,
        field: ExtractedField,
        evidence: EvidenceAssessment,
        recheck: RecheckAssessment,
        field_rules: list[RuleEvaluation],
        signals: VerificationSignals,
    ) -> tuple[DecisionOutcome, QualitativeEvidenceStatus, str]:
        # 1. ABSTAIN: unreadable page, model abstention, missing evidence, or unresolved ambiguity
        if not signals.page_readable:
            return (
                "ABSTAIN",
                "UNAVAILABLE",
                "Abstained: source page failed readability diagnostics (UNREADABLE).",
            )
        if signals.model_abstained:
            return (
                "ABSTAIN",
                "UNAVAILABLE",
                "Abstained: Patram 1.5 abstained or returned no value for this field.",
            )
        if evidence.evidence_missing:
            return (
                "ABSTAIN",
                "UNAVAILABLE",
                "Abstained: source page or verbatim evidence quote is missing.",
            )
        if signals.ambiguity_flagged and not evidence.answer_supported_by_quote:
            return (
                "ABSTAIN",
                "INSUFFICIENT",
                f"Abstained: ambiguity flagged ({field.ambiguity_reason or 'unspecified'}).",
            )

        # 2. REVIEW_REQUIRED: conflicts, rule failures, recheck disagreement, unsupported value
        if signals.has_rule_failure:
            failed_ids = [r.rule_id for r in field_rules if r.status == "FAIL"]
            return (
                "REVIEW_REQUIRED",
                "CONFLICTING",
                f"Review required: deterministic rule failure ({', '.join(failed_ids)}).",
            )
        if recheck.executed and recheck.recheck_abstained:
            return (
                "REVIEW_REQUIRED",
                "INSUFFICIENT",
                "Review required: targeted consistency recheck abstained on a high-risk field.",
            )
        if recheck.executed and recheck.agrees_with_primary is False:
            return (
                "REVIEW_REQUIRED",
                "CONFLICTING",
                "Review required: targeted consistency recheck disagreed with primary extraction.",
            )
        if evidence.conflicting_evidence:
            return (
                "REVIEW_REQUIRED",
                "CONFLICTING",
                "Review required: conflicting evidence or ambiguity detected in quote.",
            )
        if evidence.unsupported_transformation:
            return (
                "REVIEW_REQUIRED",
                "CONFLICTING",
                "Review required: normalized value is not supported by original printed value.",
            )
        if not evidence.answer_supported_by_quote:
            return (
                "REVIEW_REQUIRED",
                "INSUFFICIENT",
                "Review required: extracted answer is not supported by evidence quote.",
            )
        if recheck.is_high_risk and not recheck.executed:
            return (
                "REVIEW_REQUIRED",
                "INSUFFICIENT",
                "Review required: high-risk field consistency recheck did not execute.",
            )

        # 3. VERIFIED: evidence sufficient, consistency checks pass, no unresolved conflict
        return (
            "VERIFIED",
            "SUFFICIENT",
            "Verified: evidence supports value, consistency checks passed, no conflicts.",
        )
