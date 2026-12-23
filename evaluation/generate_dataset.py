"""Generate the SatyaCheck Silent Error Challenge Benchmark dataset.

Produces 50 synthetic document packages (5 per category across 10 categories)
with 11 important fields per document = 550 labelled field-level evaluation cases.
Starts from clean synthetic documents and creates controlled mutated copies
without modifying the original clean ground-truth records.
"""

from __future__ import annotations

import argparse
import hashlib
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFilter

from evaluation.schemas.dataset_schema import (
    BenchmarkManifest,
    CategoryName,
    Difficulty,
    EvaluationCase,
    ExpectedDecision,
    SyntheticDocumentPackage,
)

DATASET_VERSION = "1.0.0"

CATEGORIES: tuple[CategoryName, ...] = (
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
)

FIELD_ORDER: tuple[str, ...] = (
    "invoice_number",
    "invoice_date",
    "due_date",
    "vendor_name",
    "quantity",
    "unit_rate",
    "line_amount",
    "subtotal",
    "tax_amount",
    "discount",
    "grand_total",
)


def _clean_fields(idx: int) -> dict[str, Any]:
    qty = 2 + (idx % 4)
    rate = 250.0 + (idx * 50.0)
    line_amt = round(qty * rate, 2)
    subtotal = line_amt
    tax = round(subtotal * 0.18, 2)
    discount = 0.0
    total = round(subtotal + tax - discount, 2)
    return {
        "invoice_number": f"INV-SYN-2026-{idx + 1:03d}",
        "invoice_date": f"2026-03-{10 + idx:02d}",
        "due_date": f"2026-04-{10 + idx:02d}",
        "vendor_name": f"Synthetic Supply Co. #{idx + 1}",
        "quantity": qty,
        "unit_rate": rate,
        "line_amount": line_amt,
        "subtotal": subtotal,
        "tax_amount": tax,
        "discount": discount,
        "grand_total": total,
    }


def _render_document_pages(
    doc_id: str,
    fields: dict[str, Any],
    category: CategoryName,
    out_dir: Path,
) -> tuple[list[str], str]:
    """Render 1 (or 2) synthetic document PNGs with controlled visual mutations."""
    out_dir.mkdir(parents=True, exist_ok=True)
    img = Image.new("RGB", (900, 1100), color="white")
    draw = ImageDraw.Draw(img)

    draw.rectangle((30, 30, 870, 1070), outline="black", width=2)
    draw.text((50, 55), f"SYNTHETIC TAX INVOICE ({doc_id})", fill="black")

    y = 120
    blur_box: tuple[int, int, int, int] | None = None
    for name in FIELD_ORDER:
        val = fields[name]
        if category == "missing_information" and name == "tax_amount":
            line = f"{name}: [BLANK]"
        elif category == "wrong_unit_or_normalized_value" and name == "quantity":
            line = f"{name}: {val} kg (Converted: {float(val) * 100.0} g)"
        else:
            line = f"{name}: {val}"
        draw.text((50, y), line, fill="black")
        if category == "blurred_or_unreadable" and name == "grand_total":
            blur_box = (45, y - 5, 450, y + 25)
        y += 55

    if category == "duplicate_labels_ambiguous":
        dup_val = float(fields["grand_total"]) + 250.0
        draw.text((50, y + 20), f"grand_total: {dup_val}", fill="black")
    if category == "table_row_association_error":
        draw.text((50, y + 20), "Row 1: Item A | 500.0  Row 2: Item B | 999.0", fill="black")

    if blur_box is not None:
        region = img.crop(blur_box).filter(ImageFilter.GaussianBlur(radius=6))
        img.paste(region, blur_box)

    p1_path = out_dir / f"{doc_id}_p1.png"
    img.save(p1_path, format="PNG")
    paths = [str(p1_path)]

    hasher = hashlib.sha256()
    hasher.update(p1_path.read_bytes())

    if category == "conflicting_evidence_across_pages":
        img2 = Image.new("RGB", (900, 1100), color="white")
        d2 = ImageDraw.Draw(img2)
        d2.rectangle((30, 30, 870, 1070), outline="black", width=2)
        d2.text((50, 55), f"SYNTHETIC SUMMARY PAGE 2 ({doc_id})", fill="black")
        d2.text(
            (50, 140),
            f"grand_total: {round(float(fields['grand_total']) + 100.0, 2)}",
            fill="black",
        )
        p2_path = out_dir / f"{doc_id}_p2.png"
        img2.save(p2_path, format="PNG")
        paths.append(str(p2_path))
        hasher.update(p2_path.read_bytes())

    return paths, hasher.hexdigest()


def _mutate_package(
    base_fields: dict[str, Any], category: CategoryName
) -> tuple[dict[str, Any], dict[str, ExpectedDecision], str, Difficulty]:
    """Create a controlled mutated copy without altering base_fields."""
    mutated = dict(base_fields)
    expected: dict[str, ExpectedDecision] = {k: "VERIFIED" for k in FIELD_ORDER}
    difficulty: Difficulty = "medium"

    if category == "clean_correct":
        return mutated, expected, "NONE", "easy"
    if category == "incorrect_digit_or_amount":
        mutated["grand_total"] = round(float(base_fields["grand_total"]) + 10.0, 2)
        expected["grand_total"] = "REVIEW_REQUIRED"
        return mutated, expected, "M_DIGIT_PERTURBATION", "hard"
    if category == "missing_information":
        mutated["tax_amount"] = None
        expected["tax_amount"] = "ABSTAIN"
        return mutated, expected, "M_MISSING_FIELD", "easy"
    if category == "blurred_or_unreadable":
        expected["grand_total"] = "ABSTAIN"
        return mutated, expected, "M_BLURRED_REGION", "medium"
    if category == "conflicting_dates":
        mutated["due_date"] = "2025-01-01"
        expected["due_date"] = "REVIEW_REQUIRED"
        expected["invoice_date"] = "REVIEW_REQUIRED"
        return mutated, expected, "M_CONFLICTING_DATES", "medium"
    if category == "table_row_association_error":
        mutated["line_amount"] = round(float(base_fields["line_amount"]) + 111.0, 2)
        expected["line_amount"] = "REVIEW_REQUIRED"
        expected["subtotal"] = "REVIEW_REQUIRED"
        return mutated, expected, "M_TABLE_ROW_SWAP", "hard"
    if category == "arithmetic_inconsistency":
        mutated["grand_total"] = round(float(base_fields["grand_total"]) + 75.0, 2)
        expected["grand_total"] = "REVIEW_REQUIRED"
        expected["subtotal"] = "REVIEW_REQUIRED"
        return mutated, expected, "M_ARITHMETIC_MISMATCH", "medium"
    if category == "wrong_unit_or_normalized_value":
        expected["quantity"] = "REVIEW_REQUIRED"
        return mutated, expected, "M_WRONG_UNIT_CONVERSION", "hard"
    if category == "duplicate_labels_ambiguous":
        expected["grand_total"] = "ABSTAIN"
        return mutated, expected, "M_DUPLICATE_AMBIGUOUS_LABEL", "hard"
    if category == "conflicting_evidence_across_pages":
        expected["grand_total"] = "REVIEW_REQUIRED"
        return mutated, expected, "M_CROSS_PAGE_CONFLICT", "hard"

    return mutated, expected, "NONE", difficulty


def generate_benchmark_dataset(
    output_root: Path, docs_per_category: int = 5
) -> BenchmarkManifest:
    """Generate 50 synthetic documents (5 per category) and 550 evaluation cases."""
    synthetic_dir = output_root / "synthetic"
    gt_dir = output_root / "ground_truth"
    gt_dir.mkdir(parents=True, exist_ok=True)

    documents: list[SyntheticDocumentPackage] = []
    all_cases: list[EvaluationCase] = []
    cat_counts: dict[str, int] = {}

    for cat in CATEGORIES:
        cat_counts[cat] = 0
        for idx in range(docs_per_category):
            base_id = f"base_{idx + 1:02d}"
            doc_id = f"{cat}_{idx + 1:02d}"
            clean = _clean_fields(idx)
            mutated_fields, expected_decisions, mutation_type, diff = _mutate_package(
                clean, cat
            )
            page_paths, doc_hash = _render_document_pages(
                doc_id, mutated_fields, cat, synthetic_dir / cat
            )

            cases: list[EvaluationCase] = []
            for f_name in FIELD_ORDER:
                gt_val = clean[f_name]
                exp_dec = expected_decisions[f_name]
                exp_ev = (
                    None
                    if exp_dec == "ABSTAIN"
                    else f"{f_name}: {mutated_fields[f_name]}"
                )
                case = EvaluationCase(
                    case_id=f"{doc_id}__{f_name}",
                    document_id=doc_id,
                    category=cat,
                    page_number=1,
                    field_name=f_name,
                    ground_truth_value=gt_val,
                    mutation_type=mutation_type if exp_dec != "VERIFIED" else "NONE",
                    expected_decision=exp_dec,
                    expected_evidence=exp_ev,
                    difficulty=diff,
                    source_document_hash=doc_hash,
                )
                cases.append(case)
                all_cases.append(case)
                cat_counts[cat] += 1

            documents.append(
                SyntheticDocumentPackage(
                    document_id=doc_id,
                    category=cat,
                    base_document_id=base_id,
                    mutation_type=mutation_type,
                    page_paths=page_paths,
                    source_document_hash=doc_hash,
                    cases=cases,
                )
            )

    manifest = BenchmarkManifest(
        dataset_version=DATASET_VERSION,
        generated_at=datetime.now(UTC).isoformat(),
        total_documents=len(documents),
        total_cases=len(all_cases),
        categories=cat_counts,
        documents=documents,
    )
    (gt_dir / "manifest.json").write_text(
        manifest.model_dump_json(indent=2), encoding="utf-8"
    )
    with (gt_dir / "cases.jsonl").open("w", encoding="utf-8") as fh:
        for c in all_cases:
            fh.write(c.model_dump_json() + "\n")
    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate SatyaCheck benchmark dataset.")
    parser.add_argument("--dataset-dir", type=Path, default=Path("dataset"))
    parser.add_argument("--docs-per-category", type=int, default=5)
    args = parser.parse_args()

    manifest = generate_benchmark_dataset(
        args.dataset_dir, docs_per_category=args.docs_per_category
    )
    print(
        f"Generated {manifest.total_documents} documents and "
        f"{manifest.total_cases} labelled cases (v{manifest.dataset_version})."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
