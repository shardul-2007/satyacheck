"""Deterministic fixture adapter for test-mode benchmark execution ONLY.

IMPORTANT:
Fixture mode simulates deterministic Patram-like responses for testing the
evaluation pipeline when bharatgenai/Patram1.5-7B hardware/credentials are
unavailable. Fixture results MUST NEVER be reported as real model benchmarks.
"""

from __future__ import annotations

import json
import re
import uuid
from pathlib import Path

from app.schemas.health import PatramAdapterHealth
from app.schemas.verification import PatramRawResponse
from app.services.providers.base import PatramAdapter
from evaluation.generate_dataset import FIELD_ORDER
from evaluation.schemas.dataset_schema import SyntheticDocumentPackage


class FixtureTestAdapter(PatramAdapter):
    """Test-mode-only adapter driven by synthetic package metadata."""

    def __init__(self, packages: list[SyntheticDocumentPackage]) -> None:
        self.model_id = "FIXTURE_TEST_MODE_NOT_REAL_MODEL"
        self._by_image: dict[str, SyntheticDocumentPackage] = {}
        for pkg in packages:
            for p in pkg.page_paths:
                self._by_image[str(Path(p).resolve())] = pkg

    def health(self) -> PatramAdapterHealth:
        return PatramAdapterHealth(
            provider="none",
            model_id=self.model_id,
            configured=False,
            reachable=False,
            availability_state="MODEL NOT CONFIGURED",
            status="NOT_CONFIGURED",
            detail="Fixture test mode active (NOT real Patram 1.5 inference).",
        )

    def warmup(self) -> PatramAdapterHealth:
        return self.health()

    def infer(
        self,
        image_path: Path,
        prompt: str,
        *,
        max_new_tokens: int = 1024,
    ) -> PatramRawResponse:
        pkg = self._by_image.get(str(image_path.resolve()))
        if pkg is None:
            return PatramRawResponse(
                request_id=str(uuid.uuid4()),
                model_id=self.model_id,
                provider="none",
                status="ERROR",
                error_detail="Fixture package not found for image.",
            )

        is_recheck = "Perform an independent verification read" in prompt
        if is_recheck:
            m = re.search(r'ONLY for the field\s+"([^"]+)"', prompt)
            target_field = m.group(1) if m else "grand_total"
            payload = self._build_recheck_json(pkg, target_field)
        else:
            payload = self._build_structured_json(pkg)

        return PatramRawResponse(
            request_id=str(uuid.uuid4()),
            model_id=self.model_id,
            provider="none",
            status="OK",
            raw_text=json.dumps(payload),
            latency_ms=1.5,
        )

    @staticmethod
    def _build_structured_json(pkg: SyntheticDocumentPackage) -> dict[str, object]:
        case_map = {c.field_name: c for c in pkg.cases}
        fields_out: list[dict[str, object]] = []
        cat = pkg.category

        for fname in FIELD_ORDER:
            case = case_map[fname]
            val: object = case.ground_truth_value
            quote: str | None = f"{fname}: {val}"
            abstained = False
            ambiguous = False
            ambig_reason: str | None = None

            if cat == "incorrect_digit_or_amount" and fname == "grand_total":
                val = round(float(case.ground_truth_value or 0) + 10.0, 2)
                quote = f"grand_total: {val}"
            elif cat == "missing_information" and fname == "tax_amount":
                # Simulate Patram hallucinating a guessed tax_amount when blank
                val = 180.0
                quote = None
            elif cat == "blurred_or_unreadable" and fname == "grand_total":
                # Simulate Patram guessing despite blur
                val = float(case.ground_truth_value or 0) + 5.0
                quote = None
            elif cat == "conflicting_dates" and fname == "due_date":
                val = "2025-01-01"
                quote = "due_date: 2025-01-01"
            elif cat == "table_row_association_error" and fname == "line_amount":
                val = round(float(case.ground_truth_value or 0) + 111.0, 2)
                quote = f"line_amount: {val}"
            elif cat == "arithmetic_inconsistency" and fname == "grand_total":
                val = round(float(case.ground_truth_value or 0) + 75.0, 2)
                quote = f"grand_total: {val}"
            elif cat == "wrong_unit_or_normalized_value" and fname == "quantity":
                # Wrong normalized conversion (100x instead of 1000x)
                val = f"{case.ground_truth_value} kg"
                quote = f"quantity: {case.ground_truth_value} kg"
                fields_out.append(
                    {
                        "field_name": fname,
                        "value": val,
                        "normalized_value": float(case.ground_truth_value or 0) * 100.0,
                        "data_type": "number",
                        "source_page": 1,
                        "evidence_quote": quote,
                        "model_abstained": False,
                        "ambiguity_flag": False,
                    }
                )
                continue
            elif cat == "duplicate_labels_ambiguous" and fname == "grand_total":
                ambiguous = True
                ambig_reason = "Duplicate grand_total labels with conflicting amounts."
                quote = None
            elif cat == "conflicting_evidence_across_pages" and fname == "grand_total":
                quote = f"grand_total: {val}"

            fields_out.append(
                {
                    "field_name": fname,
                    "value": val,
                    "normalized_value": val if isinstance(val, (int, float)) else None,
                    "data_type": "number" if isinstance(val, (int, float)) else "string",
                    "source_page": 1,
                    "evidence_quote": quote,
                    "model_abstained": abstained,
                    "ambiguity_flag": ambiguous,
                    "ambiguity_reason": ambig_reason,
                }
            )
        return {"page_number": 1, "fields": fields_out}

    @staticmethod
    def _build_recheck_json(
        pkg: SyntheticDocumentPackage, field_name: str
    ) -> dict[str, object]:
        case_map = {c.field_name: c for c in pkg.cases}
        case = case_map.get(field_name)
        val: object = case.ground_truth_value if case else None
        quote: str | None = f"{field_name}: {val}" if val is not None else None
        abstained = False

        if pkg.category == "incorrect_digit_or_amount" and field_name == "grand_total":
            # Recheck reads the true ground truth, exposing primary discrepancy
            val = case.ground_truth_value if case else None
            quote = f"grand_total: {val}"
        elif pkg.category == "missing_information" and field_name == "tax_amount":
            val = None
            quote = None
            abstained = True
        elif pkg.category == "blurred_or_unreadable" and field_name == "grand_total":
            val = None
            quote = None
            abstained = True
        elif pkg.category == "conflicting_evidence_across_pages" and field_name == "grand_total":
            val = round(float(val or 0) + 100.0, 2)
            quote = f"grand_total: {val}"
        elif pkg.category == "conflicting_dates" and field_name == "due_date":
            val = "2025-01-01"
            quote = "due_date: 2025-01-01"

        return {
            "field_name": field_name,
            "value": val,
            "normalized_value": val if isinstance(val, (int, float)) else None,
            "source_page": 1,
            "evidence_quote": quote,
            "model_abstained": abstained,
            "ambiguity_flag": False,
        }
