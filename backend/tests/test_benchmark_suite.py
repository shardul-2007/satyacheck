"""Tests for the SatyaCheck Silent Error Challenge Benchmark suite."""

import json
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from evaluation.generate_dataset import CATEGORIES, generate_benchmark_dataset  # noqa: E402
from evaluation.metrics import compute_metrics  # noqa: E402
from evaluation.run_all import run_benchmark_suite  # noqa: E402


def test_dataset_generator_creates_50_docs_and_550_cases(tmp_path: Path) -> None:
    manifest = generate_benchmark_dataset(tmp_path / "dataset", docs_per_category=5)
    assert manifest.total_documents == 50
    assert manifest.total_cases == 550
    assert set(manifest.categories.keys()) == set(CATEGORIES)

    sample_case = manifest.documents[0].cases[0]
    assert sample_case.case_id
    assert sample_case.document_id
    assert len(sample_case.source_document_hash) == 64


def test_run_all_refuses_fake_real_mode_when_patram_unavailable(tmp_path: Path) -> None:
    with pytest.raises(RuntimeError, match="Real Patram 1.5 is not available"):
        run_benchmark_suite(
            dataset_dir=tmp_path / "dataset",
            output_dir=tmp_path / "reports",
            mode="real",
            docs_per_category=1,
        )


def test_run_all_fixture_mode_reduces_silent_error_escape_rate(tmp_path: Path) -> None:
    out_dir = tmp_path / "reports"
    res = run_benchmark_suite(
        dataset_dir=tmp_path / "dataset",
        output_dir=out_dir,
        mode="fixture",
        docs_per_category=2,
    )
    assert res["metadata"]["run_mode"] == "FIXTURE_TEST_MODE_NOT_REAL_MODEL"
    assert res["metadata"]["total_documents"] == 20
    assert res["metadata"]["total_cases"] == 220

    base_ser = res["baseline_metrics"]["silent_error_escape_rate"]
    sc_ser = res["satyacheck_metrics"]["silent_error_escape_rate"]
    assert base_ser is not None and sc_ser is not None
    assert sc_ser < base_ser

    summary_path = Path(res["paths"]["summary_json"])
    assert summary_path.exists()
    assert Path(res["paths"]["comparison_csv"]).exists()
    assert Path(res["paths"]["markdown_report"]).exists()
    summary = json.loads(summary_path.read_text(encoding="utf-8"))
    assert summary["metadata"]["run_mode"] == "FIXTURE_TEST_MODE_NOT_REAL_MODEL"

    # Verify baseline & SatyaCheck evaluated the exact same input cases
    cases_payload = json.loads(Path(res["paths"]["cases_json"]).read_text(encoding="utf-8"))
    base_ids = [c["case_id"] for c in cases_payload["baseline_cases"]]
    sc_ids = [c["case_id"] for c in cases_payload["satyacheck_cases"]]
    assert base_ids == sc_ids
    assert len(base_ids) == 220


def test_dataset_mutations_are_reproducible_and_ground_truth_loads(tmp_path: Path) -> None:
    from evaluation.schemas.dataset_schema import BenchmarkManifest

    m1 = generate_benchmark_dataset(tmp_path / "run1", docs_per_category=1)
    m2 = generate_benchmark_dataset(tmp_path / "run2", docs_per_category=1)

    assert [d.source_document_hash for d in m1.documents] == [
        d.source_document_hash for d in m2.documents
    ]
    loaded = BenchmarkManifest.model_validate_json(
        (tmp_path / "run1" / "ground_truth" / "manifest.json").read_text(encoding="utf-8")
    )
    assert loaded.total_documents == 10
    assert loaded.total_cases == 110


def test_metrics_definitions_and_denominators() -> None:
    records = [
        # Incorrect answer marked VERIFIED -> silent error escape
        {
            "category": "incorrect_digit_or_amount",
            "expected_decision": "REVIEW_REQUIRED",
            "predicted_decision": "VERIFIED",
            "exact_match": False,
            "has_evidence_support": True,
            "latency_ms": 10.0,
        },
        # Incorrect answer caught as REVIEW_REQUIRED
        {
            "category": "arithmetic_inconsistency",
            "expected_decision": "REVIEW_REQUIRED",
            "predicted_decision": "REVIEW_REQUIRED",
            "exact_match": False,
            "has_evidence_support": True,
            "latency_ms": 20.0,
        },
        # Missing/insufficient case properly abstained
        {
            "category": "missing_information",
            "expected_decision": "ABSTAIN",
            "predicted_decision": "ABSTAIN",
            "exact_match": False,
            "has_evidence_support": False,
            "latency_ms": 15.0,
        },
        # Clean correct case verified
        {
            "category": "clean_correct",
            "expected_decision": "VERIFIED",
            "predicted_decision": "VERIFIED",
            "exact_match": True,
            "has_evidence_support": True,
            "latency_ms": 12.0,
        },
    ]
    m = compute_metrics(records)
    # 1 silent escape out of 3 incorrect-answer cases
    assert m["silent_error_escape_rate"] == 0.3333
    # 1 false accept out of 3 expected != VERIFIED cases
    assert m["false_acceptance_rate"] == 0.3333
    # 0 false rejects out of 1 expected == VERIFIED case
    assert m["false_rejection_rate"] == 0.0
    # 1 correct abstain out of 1 expected == ABSTAIN case
    assert m["correct_abstention_rate"] == 1.0
