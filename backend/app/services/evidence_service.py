"""Module 1: Evidence Validation Service.

Evaluates whether each extracted field has a valid source page, a non-empty
verbatim evidence quote, quote-to-answer consistency, and justified normalization.
Never invents page numbers or quotes, and explicitly notes that a model-generated
quote is self-reported rather than independent proof.
"""

from __future__ import annotations

import re

from app.schemas.extraction import ExtractedField
from app.schemas.verification import (
    EvidenceAssessment,
    EvidenceLocatorStatus,
    PageArtifact,
)

_NUMBER_TOKEN_RE = re.compile(r"[-+]?\d[\d,]*\.?\d*")


def _extract_numeric_tokens(text: str) -> list[float]:
    tokens: list[float] = []
    for raw in _NUMBER_TOKEN_RE.findall(text):
        try:
            tokens.append(float(raw.replace(",", "")))
        except ValueError:
            continue
    return tokens


def _normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


class EvidenceService:
    """Validates extracted fields against document page existence and returned quotes."""

    def validate(
        self, field: ExtractedField, pages: list[PageArtifact]
    ) -> EvidenceAssessment:
        """Assess evidence support for a single ExtractedField."""
        valid_pages = {p.page_number for p in pages}
        page_exists = (
            field.source_page is not None and field.source_page in valid_pages
        )

        quote = (
            field.evidence_quote.strip()
            if isinstance(field.evidence_quote, str) and field.evidence_quote.strip()
            else None
        )
        quote_present = quote is not None
        evidence_missing = (not page_exists) or (not quote_present)

        notes: list[str] = []
        if not page_exists:
            notes.append(
                "Referenced source_page is missing or does not exist in document."
            )
        if not quote_present:
            notes.append("No verbatim evidence_quote was returned by the model.")
        else:
            notes.append(
                "Evidence quote is model-reported; a quote alone is not independent proof."
            )

        answer_supported = False
        conflicting_evidence = bool(field.ambiguity_flag)
        unsupported_transformation = False

        if field.ambiguity_flag:
            notes.append(
                f"Ambiguity flagged: {field.ambiguity_reason or 'unspecified ambiguity'}."
            )

        if quote_present and field.value is not None:
            norm_quote = _normalize_text(quote or "")
            norm_val = _normalize_text(str(field.value))
            if norm_val and norm_val in norm_quote:
                answer_supported = True
            else:
                # Check numeric equivalence if both contain numbers
                val_nums = _extract_numeric_tokens(str(field.value))
                quote_nums = _extract_numeric_tokens(quote or "")
                if val_nums and quote_nums:
                    if any(abs(val_nums[0] - qn) <= 0.01 for qn in quote_nums):
                        answer_supported = True
                    else:
                        conflicting_evidence = True
                        notes.append(
                            "Numeric value conflicts with numeric tokens in evidence_quote."
                        )
                else:
                    notes.append(
                        "Extracted value does not appear verbatim in the returned evidence_quote."
                    )

        # Check whether normalized_value introduces an unsupported transformation
        if (
            field.value is not None
            and field.normalized_value is not None
            and isinstance(field.normalized_value, (int, float))
        ):
            val_nums = _extract_numeric_tokens(str(field.value))
            if not val_nums or abs(val_nums[0] - float(field.normalized_value)) > 0.01:
                unsupported_transformation = True
                notes.append(
                    "Numeric normalized_value does not match numeric tokens in original value."
                )

        if page_exists and quote_present and answer_supported and not conflicting_evidence:
            locator_status: EvidenceLocatorStatus = "AVAILABLE"
        elif page_exists and quote_present:
            locator_status = "PARTIAL"
        else:
            locator_status = "UNAVAILABLE"

        return EvidenceAssessment(
            field_name=field.field_name,
            source_page=field.source_page if page_exists else None,
            page_exists=page_exists,
            evidence_quote=quote,
            quote_present=quote_present,
            answer_supported_by_quote=answer_supported,
            evidence_missing=evidence_missing,
            conflicting_evidence=conflicting_evidence,
            unsupported_transformation=unsupported_transformation,
            original_value=field.value,
            normalized_value=field.normalized_value,
            locator_status=locator_status,
            is_self_reported_only=True,
            notes=notes,
        )
