"""Baseline runner: Patram 1.5 alone without SatyaCheck verification."""

from __future__ import annotations

import time
from pathlib import Path
from typing import Any

from app.services.patram_client import PatramClient
from app.services.providers.base import PatramAdapter
from evaluation.generate_dataset import FIELD_ORDER
from evaluation.schemas.dataset_schema import BenchmarkManifest, EvaluationCase


def _values_match(predicted: Any, ground_truth: Any) -> bool:
    if predicted is None and ground_truth is None:
        return True
    if predicted is None or ground_truth is None:
        return False
    try:
        return abs(float(predicted) - float(ground_truth)) <= 0.01
    except (TypeError, ValueError):
        return str(predicted).strip().lower() == str(ground_truth).strip().lower()


def run_baseline(
    manifest: BenchmarkManifest, adapter: PatramAdapter
) -> list[dict[str, Any]]:
    """Run Patram alone across all benchmark packages and return per-case records."""
    client = PatramClient(adapter)
    records: list[dict[str, Any]] = []

    for pkg in manifest.documents:
        t0 = time.perf_counter()
        extraction = client.extract_structured_fields(
            Path(pkg.page_paths[0]), fields=FIELD_ORDER, page_number=1
        )
        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        by_name = {f.field_name: f for f in extraction.fields}

        for case in pkg.cases:
            records.append(_score_baseline_case(case, by_name.get(case.field_name), elapsed_ms))

    return records


def _score_baseline_case(
    case: EvaluationCase, field: Any, doc_latency_ms: float
) -> dict[str, Any]:
    if field is None:
        return {
            "case_id": case.case_id,
            "document_id": case.document_id,
            "category": case.category,
            "field_name": case.field_name,
            "ground_truth_value": case.ground_truth_value,
            "predicted_value": None,
            "predicted_decision": "ABSTAIN",
            "expected_decision": case.expected_decision,
            "exact_match": False,
            "has_evidence_support": False,
            "latency_ms": doc_latency_ms,
        }

    pred_val = (
        field.normalized_value if field.normalized_value is not None else field.value
    )
    # Baseline has no verification layer: any non-abstained output is emitted as VERIFIED
    pred_decision = "ABSTAIN" if field.model_abstained else "VERIFIED"
    exact = (not field.model_abstained) and _values_match(
        pred_val, case.ground_truth_value
    )
    has_ev = bool(field.source_page is not None and field.evidence_quote)

    return {
        "case_id": case.case_id,
        "document_id": case.document_id,
        "category": case.category,
        "field_name": case.field_name,
        "ground_truth_value": case.ground_truth_value,
        "predicted_value": pred_val,
        "predicted_decision": pred_decision,
        "expected_decision": case.expected_decision,
        "exact_match": exact,
        "has_evidence_support": has_ev,
        "latency_ms": doc_latency_ms,
    }
