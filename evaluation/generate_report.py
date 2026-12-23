"""Reproducible JSON, CSV, and Markdown report generator for SatyaCheck benchmarks."""

from __future__ import annotations

import csv
import json
from pathlib import Path
from typing import Any


def _fmt(val: float | None) -> str:
    if val is None:
        return "N/A"
    return f"{val * 100:.2f}%"


def _row(label: str, base: dict[str, Any], sc: dict[str, Any], key: str) -> str:
    return f"| {label} | {_fmt(base.get(key))} | {_fmt(sc.get(key))} |"


def write_benchmark_outputs(
    *,
    output_dir: Path,
    metadata: dict[str, Any],
    baseline_records: list[dict[str, Any]],
    satyacheck_records: list[dict[str, Any]],
    baseline_metrics: dict[str, Any],
    satyacheck_metrics: dict[str, Any],
    baseline_by_cat: dict[str, dict[str, Any]],
    satyacheck_by_cat: dict[str, dict[str, Any]],
) -> dict[str, Path]:
    """Write reproducible JSON, CSV, and Markdown benchmark reports."""
    output_dir.mkdir(parents=True, exist_ok=True)

    summary_payload = {
        "metadata": metadata,
        "baseline": {
            "overall": baseline_metrics,
            "per_category": baseline_by_cat,
        },
        "satyacheck": {
            "overall": satyacheck_metrics,
            "per_category": satyacheck_by_cat,
        },
    }
    summary_json_path = output_dir / "benchmark_summary.json"
    summary_json_path.write_text(
        json.dumps(summary_payload, indent=2), encoding="utf-8"
    )

    cases_json_path = output_dir / "per_case_results.json"
    cases_json_path.write_text(
        json.dumps(
            {
                "metadata": metadata,
                "baseline_cases": baseline_records,
                "satyacheck_cases": satyacheck_records,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    csv_path = output_dir / "per_case_comparison.csv"
    sc_by_id = {r["case_id"]: r for r in satyacheck_records}
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(
            fh,
            fieldnames=[
                "case_id",
                "document_id",
                "category",
                "field_name",
                "expected_decision",
                "baseline_decision",
                "baseline_exact_match",
                "satyacheck_decision",
                "satyacheck_exact_match",
                "satyacheck_evidence_status",
            ],
        )
        writer.writeheader()
        for b in baseline_records:
            s = sc_by_id.get(b["case_id"], {})
            writer.writerow(
                {
                    "case_id": b["case_id"],
                    "document_id": b["document_id"],
                    "category": b["category"],
                    "field_name": b["field_name"],
                    "expected_decision": b["expected_decision"],
                    "baseline_decision": b["predicted_decision"],
                    "baseline_exact_match": b["exact_match"],
                    "satyacheck_decision": s.get("predicted_decision"),
                    "satyacheck_exact_match": s.get("exact_match"),
                    "satyacheck_evidence_status": s.get("qualitative_evidence_status"),
                }
            )

    md_path = output_dir / "BENCHMARK_REPORT.md"
    b = baseline_metrics
    s = satyacheck_metrics
    md_lines = [
        "# SatyaCheck Silent Error Challenge — Benchmark Report",
        "",
        f"> **Run Mode:** `{metadata['run_mode']}`",
        (
            f"> **Model:** `{metadata['model_version']}` · "
            f"**Prompt:** `{metadata['prompt_version']}` · "
            f"**Dataset:** `v{metadata['dataset_version']}`"
        ),
        f"> **Timestamp:** `{metadata['run_timestamp']}`",
        "",
        "## 1. Baseline (Patram Alone) vs. SatyaCheck",
        "",
        "| Metric | Patram Alone | Patram + SatyaCheck |",
        "| :--- | :---: | :---: |",
        _row("Exact Extraction Accuracy", b, s, "exact_extraction_accuracy"),
        _row("Field Precision", b, s, "field_precision"),
        _row("Field Recall", b, s, "field_recall"),
        _row("**Silent Error Escape Rate** (lower is better)", b, s, "silent_error_escape_rate"),
        _row("Error Detection Recall", b, s, "error_detection_recall"),
        _row("False Acceptance Rate (`expected != VERIFIED`)", b, s, "false_acceptance_rate"),
        _row("False Rejection Rate (`expected == VERIFIED`)", b, s, "false_rejection_rate"),
        _row("Correct Abstention Rate", b, s, "correct_abstention_rate"),
        _row("Coverage", b, s, "coverage"),
        _row("Evidence Support Rate", b, s, "evidence_support_rate"),
        "",
        "## 2. SatyaCheck Confusion Matrix (Expected × Predicted)",
        "",
        "| Expected \\ Predicted | VERIFIED | REVIEW_REQUIRED | ABSTAIN |",
        "| :--- | :---: | :---: | :---: |",
    ]
    cm = s.get("confusion_matrix", {})
    for exp in ("VERIFIED", "REVIEW_REQUIRED", "ABSTAIN"):
        row = cm.get(exp, {})
        v = row.get("VERIFIED", 0)
        rr = row.get("REVIEW_REQUIRED", 0)
        ab = row.get("ABSTAIN", 0)
        md_lines.append(f"| **{exp}** | {v} | {rr} | {ab} |")

    md_lines.extend(
        [
            "",
            "## 3. Per-Category Silent Error Escape Rate",
            "",
            "| Category | Cases | Baseline Escape Rate | SatyaCheck Escape Rate |",
            "| :--- | :---: | :---: | :---: |",
        ]
    )
    for cat, s_m in satyacheck_by_cat.items():
        b_m = baseline_by_cat.get(cat, {})
        b_ser = _fmt(b_m.get("silent_error_escape_rate"))
        s_ser = _fmt(s_m.get("silent_error_escape_rate"))
        md_lines.append(
            f"| `{cat}` | {s_m.get('total_cases', 0)} | {b_ser} | {s_ser} |"
        )

    md_path.write_text("\n".join(md_lines) + "\n", encoding="utf-8")

    return {
        "summary_json": summary_json_path,
        "cases_json": cases_json_path,
        "comparison_csv": csv_path,
        "markdown_report": md_path,
    }
