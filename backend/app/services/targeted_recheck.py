"""Module 2: Targeted Recheck Service.

Sends a second, narrowly scoped request to Patram 1.5 on the original page image
for high-risk fields. Preserves its own raw response and compares against the
primary extraction. Explicitly marks this as a same-model consistency check,
NOT statistically independent ground truth.
"""

from __future__ import annotations

from pathlib import Path

from app.prompts.patram_prompts import build_targeted_recheck_prompt
from app.schemas.extraction import ExtractedField
from app.schemas.verification import PageArtifact, RecheckAssessment
from app.services.patram_client import PatramClient
from app.services.providers.base import PatramAdapter

HIGH_RISK_FIELDS: frozenset[str] = frozenset(
    {
        "invoice_number",
        "invoice_date",
        "due_date",
        "issue_date",
        "expiry_date",
        "subtotal",
        "tax_amount",
        "cgst",
        "sgst",
        "igst",
        "discount",
        "grand_total",
        "total_amount",
        "amount_in_words",
        "balance_due",
        "gstin",
        "pan",
        "ifsc",
        "account_number",
        "signature_present",
        "stamp_present",
    }
)


class TargetedRecheckService:
    """Runs narrowly scoped Patram 1.5 consistency rechecks for high-risk fields."""

    def __init__(
        self,
        adapter: PatramAdapter,
        high_risk_fields: frozenset[str] = HIGH_RISK_FIELDS,
    ) -> None:
        self.client = PatramClient(adapter)
        self.high_risk_fields = high_risk_fields

    def is_high_risk(self, field_name: str) -> bool:
        return field_name.strip().lower() in self.high_risk_fields

    def recheck(
        self, field: ExtractedField, pages: list[PageArtifact]
    ) -> RecheckAssessment:
        """Execute a targeted consistency recheck if the field is high-risk."""
        high_risk = self.is_high_risk(field.field_name)
        if not high_risk:
            return RecheckAssessment(
                field_name=field.field_name,
                is_high_risk=False,
                executed=False,
                check_nature="not_executed",
                notes="Field is not classified as high-risk; targeted recheck skipped.",
            )

        page_map = {p.page_number: p for p in pages}
        target_page = (
            page_map.get(field.source_page) if field.source_page is not None else None
        )
        if target_page is None:
            return RecheckAssessment(
                field_name=field.field_name,
                is_high_risk=True,
                executed=False,
                check_nature="not_executed",
                notes="Cannot run targeted recheck: source_page is missing or invalid.",
            )

        scoped_prompt = build_targeted_recheck_prompt(
            field.field_name, target_page.page_number
        )
        primary_cmp = (
            field.normalized_value
            if field.normalized_value is not None
            else field.value
        )
        res = self.client.recheck_field(
            Path(target_page.image_path),
            field.field_name,
            primary_value=primary_cmp,
            page_number=target_page.page_number,
        )

        if res.raw_response.status != "OK":
            return RecheckAssessment(
                field_name=field.field_name,
                is_high_risk=True,
                executed=False,
                scoped_prompt=scoped_prompt,
                check_nature="not_executed",
                raw_response=res.raw_response,
                notes=(
                    f"Targeted recheck failed ({res.raw_response.status}): "
                    f"{res.raw_response.error_detail}"
                ),
            )

        return RecheckAssessment(
            field_name=field.field_name,
            is_high_risk=True,
            executed=True,
            scoped_prompt=scoped_prompt,
            recheck_value=res.recheck_field.value,
            recheck_normalized_value=res.recheck_field.normalized_value,
            recheck_abstained=res.recheck_field.model_abstained,
            agrees_with_primary=res.agrees_with_primary,
            check_nature="consistency_check_same_model",
            raw_response=res.raw_response,
            notes=(
                "Same-model consistency check only (not statistically independent ground truth)."
            ),
        )
