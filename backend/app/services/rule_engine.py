"""Module 3: Deterministic Rule Engine.

Evaluates pure-Python deterministic rules ONLY when their preconditions are
satisfied:
- Never assumes a particular tax rate.
- Never assumes a missing discount is zero.
- Never compares values with different units without an explicit conversion.
"""

from __future__ import annotations

import re
from collections.abc import Sequence
from datetime import date, datetime

from app.schemas.extraction import ExtractedField
from app.schemas.verification import RuleEvaluation

_NUM_RE = re.compile(r"[-+]?\d[\d,]*\.?\d*")

_ONES = {
    "zero": 0,
    "one": 1,
    "two": 2,
    "three": 3,
    "four": 4,
    "five": 5,
    "six": 6,
    "seven": 7,
    "eight": 8,
    "nine": 9,
    "ten": 10,
    "eleven": 11,
    "twelve": 12,
    "thirteen": 13,
    "fourteen": 14,
    "fifteen": 15,
    "sixteen": 16,
    "seventeen": 17,
    "eighteen": 18,
    "nineteen": 19,
}
_TENS = {
    "twenty": 20,
    "thirty": 30,
    "forty": 40,
    "fifty": 50,
    "sixty": 60,
    "seventy": 70,
    "eighty": 80,
    "ninety": 90,
}
_SCALES = {
    "hundred": 100,
    "thousand": 1_000,
    "lakh": 100_000,
    "lakhs": 100_000,
    "million": 1_000_000,
    "crore": 10_000_000,
    "crores": 10_000_000,
}

_UNIT_FACTORS: dict[str, tuple[str, float]] = {
    "mg": ("mass", 0.001),
    "g": ("mass", 1.0),
    "kg": ("mass", 1000.0),
    "mm": ("length", 0.001),
    "cm": ("length", 0.01),
    "m": ("length", 1.0),
    "km": ("length", 1000.0),
    "ml": ("volume", 0.001),
    "l": ("volume", 1.0),
}

_DATE_FORMATS = (
    "%Y-%m-%d",
    "%d/%m/%Y",
    "%d-%m-%Y",
    "%Y/%m/%d",
    "%d %b %Y",
    "%d %B %Y",
)


def _to_float(field: ExtractedField | None) -> float | None:
    if field is None or field.model_abstained:
        return None
    val = field.normalized_value if field.normalized_value is not None else field.value
    if isinstance(val, bool) or val is None:
        return None
    if isinstance(val, (int, float)):
        return float(val)
    match = _NUM_RE.search(str(val))
    if not match:
        return None
    try:
        return float(match.group(0).replace(",", ""))
    except ValueError:
        return None


def _parse_date(raw: str) -> date | None:
    cleaned = re.sub(r"\s+", " ", raw.strip())
    for fmt in _DATE_FORMATS:
        try:
            return datetime.strptime(cleaned, fmt).date()
        except ValueError:
            continue
    return None


def parse_amount_in_words(text: str) -> float | None:
    """Parse English/Indian-scale currency words into a numeric value."""
    cleaned = re.sub(
        r"\b(rupees|inr|rs|only|and)\b", " ", text.lower().replace("-", " ")
    )
    tokens = [t for t in re.findall(r"[a-z]+", cleaned)]
    if not tokens:
        return None

    total = 0
    current = 0
    matched_any = False

    for tok in tokens:
        if tok in _ONES:
            current += _ONES[tok]
            matched_any = True
        elif tok in _TENS:
            current += _TENS[tok]
            matched_any = True
        elif tok == "hundred":
            current = (current or 1) * 100
            matched_any = True
        elif tok in _SCALES:
            scale = _SCALES[tok]
            total += (current or 1) * scale
            current = 0
            matched_any = True
        else:
            return None

    return float(total + current) if matched_any else None


class RuleEngine:
    """Evaluates deterministic validation rules with explicit preconditions."""

    def __init__(self, required_fields: Sequence[str] | None = None) -> None:
        self.required_fields = list(required_fields or [])

    def evaluate(self, fields: Sequence[ExtractedField]) -> list[RuleEvaluation]:
        """Run all deterministic rules over extracted fields."""
        by_name: dict[str, ExtractedField] = {f.field_name: f for f in fields}
        results: list[RuleEvaluation] = []

        results.append(self._rule_subtotal_line_items(fields, by_name))
        results.append(self._rule_total_equation(by_name))
        results.append(self._rule_line_item_product(by_name))
        results.extend(self._rule_calendar_dates(by_name))
        results.append(self._rule_amount_in_words(by_name))
        results.append(self._rule_required_fields(by_name))
        results.append(self._rule_unit_conversion(by_name))
        return results

    def _rule_subtotal_line_items(
        self, fields: Sequence[ExtractedField], by_name: dict[str, ExtractedField]
    ) -> RuleEvaluation:
        subtotal_f = by_name.get("subtotal")
        line_fields = [
            f for f in fields if f.field_name.startswith("line_item_amount")
        ]
        subtotal = _to_float(subtotal_f)
        line_vals = [_to_float(f) for f in line_fields]
        valid_lines = [v for v in line_vals if v is not None]

        if subtotal is None or not line_fields or len(valid_lines) != len(line_fields):
            return RuleEvaluation(
                rule_id="R001_SUBTOTAL_LINE_ITEMS",
                rule_name="Subtotal equals sum of line items",
                input_fields=["subtotal"] + [f.field_name for f in line_fields],
                preconditions="Requires numeric subtotal and all line_item_amount_* fields.",
                calculation="sum(line_item_amount_*) == subtotal",
                tolerance=0.01,
                status="NOT_APPLICABLE",
                explanation="Preconditions not met: subtotal or line item amounts missing.",
            )

        expected = round(sum(valid_lines), 2)
        passed = abs(expected - subtotal) <= 0.01
        return RuleEvaluation(
            rule_id="R001_SUBTOTAL_LINE_ITEMS",
            rule_name="Subtotal equals sum of line items",
            input_fields=["subtotal"] + [f.field_name for f in line_fields],
            preconditions="Numeric subtotal and all line_item_amount_* fields present.",
            calculation="sum(line_item_amount_*)",
            expected_result=expected,
            actual_result=subtotal,
            tolerance=0.01,
            status="PASS" if passed else "FAIL",
            explanation=(
                f"Line items sum to {expected}, subtotal is {subtotal}."
                if passed
                else f"Mismatch: line items sum to {expected} vs subtotal {subtotal}."
            ),
        )

    def _rule_total_equation(self, by_name: dict[str, ExtractedField]) -> RuleEvaluation:
        subtotal = _to_float(by_name.get("subtotal"))
        total = _to_float(by_name.get("grand_total") or by_name.get("total_amount"))
        tax = _to_float(by_name.get("tax_amount"))
        if tax is None:
            cgst = _to_float(by_name.get("cgst"))
            sgst = _to_float(by_name.get("sgst"))
            igst = _to_float(by_name.get("igst"))
            parts = [p for p in (cgst, sgst, igst) if p is not None]
            if parts:
                tax = sum(parts)
        discount = _to_float(by_name.get("discount"))

        # Strict precondition: never assume a tax rate or assume missing discount is 0
        if subtotal is None or total is None or tax is None or discount is None:
            return RuleEvaluation(
                rule_id="R002_TOTAL_EQUATION",
                rule_name="Grand total equals subtotal + taxes - discounts",
                input_fields=["subtotal", "tax_amount", "discount", "grand_total"],
                preconditions=(
                    "Requires explicit subtotal, explicit tax amount, explicit discount "
                    "(never assumed zero), and grand_total."
                ),
                calculation="subtotal + tax - discount == grand_total",
                tolerance=0.01,
                status="NOT_APPLICABLE",
                explanation=(
                    "Preconditions not met: one or more of subtotal, tax, discount, "
                    "or grand_total is absent (missing discount is never assumed zero)."
                ),
            )

        expected = round(subtotal + tax - discount, 2)
        passed = abs(expected - total) <= 0.01
        return RuleEvaluation(
            rule_id="R002_TOTAL_EQUATION",
            rule_name="Grand total equals subtotal + taxes - discounts",
            input_fields=["subtotal", "tax_amount", "discount", "grand_total"],
            preconditions="Explicit subtotal, tax, discount, and grand_total present.",
            calculation="subtotal + tax - discount",
            expected_result=expected,
            actual_result=total,
            tolerance=0.01,
            status="PASS" if passed else "FAIL",
            explanation=(
                f"Expected {expected} matches grand_total {total}."
                if passed
                else (
                    f"Mismatch: {subtotal} + {tax} - {discount} = {expected}, "
                    f"but grand_total is {total}."
                )
            ),
        )

    def _rule_line_item_product(self, by_name: dict[str, ExtractedField]) -> RuleEvaluation:
        qty = _to_float(by_name.get("quantity"))
        rate = _to_float(by_name.get("unit_rate"))
        amt = _to_float(by_name.get("line_amount"))

        if qty is None or rate is None or amt is None:
            return RuleEvaluation(
                rule_id="R003_LINE_ITEM_PRODUCT",
                rule_name="Quantity × unit rate equals line amount",
                input_fields=["quantity", "unit_rate", "line_amount"],
                preconditions="Requires numeric quantity, unit_rate, and line_amount.",
                calculation="quantity * unit_rate == line_amount",
                tolerance=0.01,
                status="NOT_APPLICABLE",
                explanation="Preconditions not met: quantity, unit_rate, or line_amount missing.",
            )

        expected = round(qty * rate, 2)
        passed = abs(expected - amt) <= 0.01
        return RuleEvaluation(
            rule_id="R003_LINE_ITEM_PRODUCT",
            rule_name="Quantity × unit rate equals line amount",
            input_fields=["quantity", "unit_rate", "line_amount"],
            preconditions="Numeric quantity, unit_rate, and line_amount present.",
            calculation="quantity * unit_rate",
            expected_result=expected,
            actual_result=amt,
            tolerance=0.01,
            status="PASS" if passed else "FAIL",
            explanation=(
                f"{qty} * {rate} = {expected} matches line_amount {amt}."
                if passed
                else f"Mismatch: {qty} * {rate} = {expected}, but line_amount is {amt}."
            ),
        )

    def _rule_calendar_dates(
        self, by_name: dict[str, ExtractedField]
    ) -> list[RuleEvaluation]:
        date_fields = ["invoice_date", "due_date", "issue_date", "expiry_date"]
        parsed_dates: dict[str, date] = {}
        evals: list[RuleEvaluation] = []

        for name in date_fields:
            f = by_name.get(name)
            if f is None or f.model_abstained or f.value is None:
                continue
            raw_str = str(f.normalized_value or f.value)
            parsed = _parse_date(raw_str)
            if parsed is None:
                evals.append(
                    RuleEvaluation(
                        rule_id=f"R004_VALID_DATE_{name.upper()}",
                        rule_name=f"Valid calendar date for {name}",
                        input_fields=[name],
                        preconditions=f"Field {name} is present and non-abstained.",
                        calculation="Calendar date parse check",
                        expected_result="Valid calendar date",
                        actual_result=raw_str,
                        status="FAIL",
                        explanation=f"'{raw_str}' is not a valid calendar date.",
                    )
                )
            else:
                parsed_dates[name] = parsed
                evals.append(
                    RuleEvaluation(
                        rule_id=f"R004_VALID_DATE_{name.upper()}",
                        rule_name=f"Valid calendar date for {name}",
                        input_fields=[name],
                        preconditions=f"Field {name} is present and non-abstained.",
                        calculation="Calendar date parse check",
                        expected_result=parsed.isoformat(),
                        actual_result=raw_str,
                        status="PASS",
                        explanation=f"Valid calendar date ({parsed.isoformat()}).",
                    )
                )

        if "invoice_date" in parsed_dates and "due_date" in parsed_dates:
            inv_d = parsed_dates["invoice_date"]
            due_d = parsed_dates["due_date"]
            passed = due_d >= inv_d
            evals.append(
                RuleEvaluation(
                    rule_id="R004_DATE_ORDER",
                    rule_name="Due date is on or after invoice date",
                    input_fields=["invoice_date", "due_date"],
                    preconditions="Both invoice_date and due_date are valid calendar dates.",
                    calculation="due_date >= invoice_date",
                    expected_result=f">= {inv_d.isoformat()}",
                    actual_result=due_d.isoformat(),
                    status="PASS" if passed else "FAIL",
                    explanation=(
                        f"due_date ({due_d}) >= invoice_date ({inv_d})."
                        if passed
                        else f"Date conflict: due_date ({due_d}) < invoice_date ({inv_d})."
                    ),
                )
            )
        return evals

    def _rule_amount_in_words(self, by_name: dict[str, ExtractedField]) -> RuleEvaluation:
        total = _to_float(by_name.get("grand_total") or by_name.get("total_amount"))
        words_f = by_name.get("amount_in_words")
        if total is None or words_f is None or words_f.model_abstained or not words_f.value:
            return RuleEvaluation(
                rule_id="R005_AMOUNT_IN_WORDS",
                rule_name="Numeric total matches amount in words",
                input_fields=["grand_total", "amount_in_words"],
                preconditions="Requires numeric grand_total and non-empty amount_in_words.",
                calculation="parse_words(amount_in_words) == grand_total",
                tolerance=0.01,
                status="NOT_APPLICABLE",
                explanation="Preconditions not met: grand_total or amount_in_words absent.",
            )

        parsed_words = parse_amount_in_words(str(words_f.value))
        if parsed_words is None:
            return RuleEvaluation(
                rule_id="R005_AMOUNT_IN_WORDS",
                rule_name="Numeric total matches amount in words",
                input_fields=["grand_total", "amount_in_words"],
                preconditions="Supported English/Indian-scale amount_in_words format.",
                calculation="parse_words(amount_in_words) == grand_total",
                status="NOT_APPLICABLE",
                explanation="Amount-in-words format not supported for deterministic parsing.",
            )

        passed = abs(parsed_words - total) <= 0.01
        return RuleEvaluation(
            rule_id="R005_AMOUNT_IN_WORDS",
            rule_name="Numeric total matches amount in words",
            input_fields=["grand_total", "amount_in_words"],
            preconditions="Numeric grand_total and parseable amount_in_words present.",
            calculation="parse_words(amount_in_words)",
            expected_result=parsed_words,
            actual_result=total,
            tolerance=0.01,
            status="PASS" if passed else "FAIL",
            explanation=(
                f"Words value ({parsed_words}) matches numeric total ({total})."
                if passed
                else f"Mismatch: amount_in_words parses to {parsed_words} vs numeric total {total}."
            ),
        )

    def _rule_required_fields(self, by_name: dict[str, ExtractedField]) -> RuleEvaluation:
        if not self.required_fields:
            return RuleEvaluation(
                rule_id="R006_REQUIRED_FIELDS",
                rule_name="Required fields present",
                input_fields=[],
                preconditions="Requires configured required_fields list.",
                calculation="All required fields present and non-abstained",
                status="NOT_APPLICABLE",
                explanation="No required_fields configured for this document profile.",
            )

        missing = [
            name
            for name in self.required_fields
            if name not in by_name
            or by_name[name].model_abstained
            or by_name[name].value is None
        ]
        passed = len(missing) == 0
        return RuleEvaluation(
            rule_id="R006_REQUIRED_FIELDS",
            rule_name="Required fields present",
            input_fields=self.required_fields,
            preconditions="Configured required_fields list is non-empty.",
            calculation="Check presence & non-abstention of required fields",
            expected_result="All present",
            actual_result="All present" if passed else f"Missing: {', '.join(missing)}",
            status="PASS" if passed else "FAIL",
            explanation=(
                "All required fields are present."
                if passed
                else f"Missing or abstained required fields: {', '.join(missing)}."
            ),
        )

    def _rule_unit_conversion(self, by_name: dict[str, ExtractedField]) -> RuleEvaluation:
        src_val = _to_float(by_name.get("source_quantity"))
        tgt_val = _to_float(by_name.get("target_quantity"))
        src_u_f = by_name.get("source_unit")
        tgt_u_f = by_name.get("target_unit")

        if (
            src_val is None
            or tgt_val is None
            or src_u_f is None
            or tgt_u_f is None
            or not src_u_f.value
            or not tgt_u_f.value
        ):
            return RuleEvaluation(
                rule_id="R007_UNIT_CONVERSION",
                rule_name="Explicit unit conversion consistency",
                input_fields=[
                    "source_quantity",
                    "source_unit",
                    "target_quantity",
                    "target_unit",
                ],
                preconditions="Requires explicit source/target quantities and units.",
                calculation="source_quantity * factor == target_quantity",
                tolerance=0.01,
                status="NOT_APPLICABLE",
                explanation="Preconditions not met: explicit unit conversion fields absent.",
            )

        su = str(src_u_f.value).strip().lower()
        tu = str(tgt_u_f.value).strip().lower()
        if su not in _UNIT_FACTORS or tu not in _UNIT_FACTORS:
            return RuleEvaluation(
                rule_id="R007_UNIT_CONVERSION",
                rule_name="Explicit unit conversion consistency",
                input_fields=[
                    "source_quantity",
                    "source_unit",
                    "target_quantity",
                    "target_unit",
                ],
                preconditions="Supported physical units.",
                calculation="Unit lookup",
                status="NOT_APPLICABLE",
                explanation=f"Unsupported unit pair ({su} -> {tu}); cannot convert safely.",
            )

        s_dim, s_fac = _UNIT_FACTORS[su]
        t_dim, t_fac = _UNIT_FACTORS[tu]
        if s_dim != t_dim:
            return RuleEvaluation(
                rule_id="R007_UNIT_CONVERSION",
                rule_name="Explicit unit conversion consistency",
                input_fields=[
                    "source_quantity",
                    "source_unit",
                    "target_quantity",
                    "target_unit",
                ],
                preconditions="Source and target units must share physical dimension.",
                calculation="Dimension check",
                expected_result=s_dim,
                actual_result=t_dim,
                status="FAIL",
                explanation=f"Incompatible unit dimensions: {su} ({s_dim}) vs {tu} ({t_dim}).",
            )

        expected = round(src_val * (s_fac / t_fac), 4)
        passed = abs(expected - tgt_val) <= 0.01
        return RuleEvaluation(
            rule_id="R007_UNIT_CONVERSION",
            rule_name="Explicit unit conversion consistency",
            input_fields=[
                "source_quantity",
                "source_unit",
                "target_quantity",
                "target_unit",
            ],
            preconditions=f"Both units are {s_dim} units.",
            calculation=f"{src_val} {su} -> {tu}",
            expected_result=expected,
            actual_result=tgt_val,
            tolerance=0.01,
            status="PASS" if passed else "FAIL",
            explanation=(
                f"{src_val} {su} equals {expected} {tu}."
                if passed
                else f"Unit conversion mismatch: {src_val} {su} = {expected} {tu}, got {tgt_val}."
            ),
        )
