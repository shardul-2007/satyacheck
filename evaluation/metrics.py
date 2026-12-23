"""Metrics calculator for the SatyaCheck Silent Error Challenge Benchmark."""

from __future__ import annotations

from collections import defaultdict
from typing import Any


def _safe_div(num: int, den: int) -> float | None:
    return round(num / den, 4) if den > 0 else None


def compute_confusion_matrix(
    records: list[dict[str, Any]],
) -> dict[str, dict[str, int]]:
    """Build 3x3 confusion matrix: expected_decision -> predicted_decision -> count."""
    labels = ("VERIFIED", "REVIEW_REQUIRED", "ABSTAIN")
    matrix: dict[str, dict[str, int]] = {
        exp: {pred: 0 for pred in labels} for exp in labels
    }
    for r in records:
        exp = str(r["expected_decision"])
        pred = str(r["predicted_decision"])
        if exp in matrix and pred in matrix[exp]:
            matrix[exp][pred] += 1
    return matrix


def compute_metrics(records: list[dict[str, Any]]) -> dict[str, Any]:
    """Compute all required Track 3 metrics for a list of per-case records."""
    total = len(records)
    if total == 0:
        return {"total_cases": 0}

    exact_matches = sum(1 for r in records if r["exact_match"])
    emitted = [r for r in records if r["predicted_decision"] != "ABSTAIN"]
    emitted_exact = sum(1 for r in emitted if r["exact_match"])

    expected_verifiable = [r for r in records if r["expected_decision"] == "VERIFIED"]
    verifiable_exact = sum(1 for r in expected_verifiable if r["exact_match"])

    # Silent error escape rate:
    # incorrect answers marked VERIFIED / all incorrect-answer cases
    incorrect_cases = [r for r in records if not r["exact_match"]]
    silent_escapes = sum(
        1 for r in incorrect_cases if r["predicted_decision"] == "VERIFIED"
    )

    # Error detection recall: anomalous cases caught as REVIEW_REQUIRED or ABSTAIN
    anomalous_cases = [r for r in records if r["expected_decision"] != "VERIFIED"]
    detected_anomalies = sum(
        1
        for r in anomalous_cases
        if r["predicted_decision"] in ("REVIEW_REQUIRED", "ABSTAIN")
    )

    # False acceptance rate: non-VERIFIED-expected cases marked VERIFIED / all non-VERIFIED-expected
    false_accepts = sum(
        1 for r in anomalous_cases if r["predicted_decision"] == "VERIFIED"
    )

    # False rejection rate: VERIFIED-expected cases marked REVIEW_REQUIRED or ABSTAIN
    false_rejects = sum(
        1
        for r in expected_verifiable
        if r["predicted_decision"] in ("REVIEW_REQUIRED", "ABSTAIN")
    )

    # Correct abstention rate: expected ABSTAIN cases that received ABSTAIN
    expected_abstain = [r for r in records if r["expected_decision"] == "ABSTAIN"]
    correct_abstains = sum(
        1 for r in expected_abstain if r["predicted_decision"] == "ABSTAIN"
    )

    evidence_supported = sum(1 for r in records if r["has_evidence_support"])
    latencies = sorted(float(r.get("latency_ms", 0.0)) for r in records)
    mean_latency = round(sum(latencies) / len(latencies), 2)
    p95_idx = min(len(latencies) - 1, int(0.95 * len(latencies)))

    return {
        "total_cases": total,
        "exact_extraction_accuracy": _safe_div(exact_matches, total),
        "field_precision": _safe_div(emitted_exact, len(emitted)),
        "field_recall": _safe_div(verifiable_exact, len(expected_verifiable)),
        "silent_error_escape_rate": _safe_div(silent_escapes, len(incorrect_cases)),
        "silent_error_escape_counts": {
            "numerator_incorrect_marked_verified": silent_escapes,
            "denominator_incorrect_cases": len(incorrect_cases),
        },
        "error_detection_recall": _safe_div(detected_anomalies, len(anomalous_cases)),
        "false_acceptance_rate": _safe_div(false_accepts, len(anomalous_cases)),
        "false_acceptance_denominator": "cases where expected_decision != VERIFIED",
        "false_rejection_rate": _safe_div(false_rejects, len(expected_verifiable)),
        "correct_abstention_rate": _safe_div(correct_abstains, len(expected_abstain)),
        "coverage": _safe_div(len(emitted), total),
        "evidence_support_rate": _safe_div(evidence_supported, total),
        "latency_ms_mean": mean_latency,
        "latency_ms_p95": latencies[p95_idx],
        "confusion_matrix": compute_confusion_matrix(records),
    }


def compute_per_category_metrics(
    records: list[dict[str, Any]],
) -> dict[str, dict[str, Any]]:
    """Compute metrics grouped by benchmark category."""
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in records:
        grouped[str(r["category"])].append(r)
    return {cat: compute_metrics(items) for cat, items in sorted(grouped.items())}
