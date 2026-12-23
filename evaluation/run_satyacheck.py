"""SatyaCheck runner: Patram 1.5 + complete verification pipeline."""

from __future__ import annotations

import time
from pathlib import Path
from typing import Any

from PIL import Image

from app.schemas.verification import PageArtifact, PageQualityMetrics
from app.services.document_processor import DocumentProcessor
from app.services.patram_client import PatramClient
from app.services.providers.base import PatramAdapter
from app.services.verification_service import VerificationService
from evaluation.generate_dataset import FIELD_ORDER
from evaluation.run_baseline import _values_match
from evaluation.schemas.dataset_schema import BenchmarkManifest


def _build_page_artifacts(page_paths: list[str]) -> list[PageArtifact]:
    artifacts: list[PageArtifact] = []
    for idx, p_str in enumerate(page_paths, start=1):
        p = Path(p_str)
        with Image.open(p) as img:
            quality: PageQualityMetrics = DocumentProcessor.assess_quality(img)
            artifacts.append(
                PageArtifact(
                    page_number=idx,
                    image_path=str(p),
                    width_px=img.width,
                    height_px=img.height,
                    dpi=200,
                    quality=quality,
                )
            )
    return artifacts


def run_satyacheck(
    manifest: BenchmarkManifest, adapter: PatramAdapter
) -> list[dict[str, Any]]:
    """Run full SatyaCheck verification pipeline across all benchmark packages."""
    client = PatramClient(adapter)
    verifier = VerificationService(adapter=adapter)
    records: list[dict[str, Any]] = []

    for pkg in manifest.documents:
        t0 = time.perf_counter()
        pages = _build_page_artifacts(pkg.page_paths)
        extraction = client.extract_structured_fields(
            Path(pkg.page_paths[0]), fields=FIELD_ORDER, page_number=1
        )
        report = verifier.verify_fields(
            document_id=pkg.document_id,
            model_id=adapter.health().model_id,
            fields=extraction.fields,
            pages=pages,
            raw_patram_responses=[extraction.raw_response],
        )
        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        audit_by_name = {entry.field_name: entry for entry in report.fields}

        for case in pkg.cases:
            entry = audit_by_name.get(case.field_name)
            if entry is None:
                records.append(
                    {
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
                        "qualitative_evidence_status": "UNAVAILABLE",
                        "decision_explanation": "Field missing from extraction.",
                        "signals": {},
                        "latency_ms": elapsed_ms,
                    }
                )
                continue

            pred_val = (
                entry.original_normalized_value
                if entry.original_normalized_value is not None
                else entry.original_patram_value
            )
            exact = (entry.decision != "ABSTAIN") and _values_match(
                pred_val, case.ground_truth_value
            )
            has_ev = bool(
                entry.evidence.page_exists and entry.evidence.quote_present
            )

            records.append(
                {
                    "case_id": case.case_id,
                    "document_id": case.document_id,
                    "category": case.category,
                    "field_name": case.field_name,
                    "ground_truth_value": case.ground_truth_value,
                    "predicted_value": pred_val,
                    "predicted_decision": entry.decision,
                    "expected_decision": case.expected_decision,
                    "exact_match": exact,
                    "has_evidence_support": has_ev,
                    "qualitative_evidence_status": entry.qualitative_evidence_status,
                    "decision_explanation": entry.decision_explanation,
                    "signals": entry.signals.model_dump(),
                    "latency_ms": elapsed_ms,
                }
            )

    return records
