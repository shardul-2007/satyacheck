"""Single-command entrypoint for the SatyaCheck Silent Error Challenge Benchmark.

Usage:
    python -m evaluation.run_all [--mode real|fixture]
"""

from __future__ import annotations

import argparse
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = REPO_ROOT / "backend"
for p in (REPO_ROOT, BACKEND_DIR):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from app.config import get_settings  # noqa: E402
from app.services.patram_client import get_patram_adapter  # noqa: E402
from app.services.providers.base import PatramAdapter  # noqa: E402
from evaluation.fixture_adapter import FixtureTestAdapter  # noqa: E402
from evaluation.generate_dataset import (  # noqa: E402
    DATASET_VERSION,
    generate_benchmark_dataset,
)
from evaluation.generate_report import write_benchmark_outputs  # noqa: E402
from evaluation.metrics import (  # noqa: E402
    compute_metrics,
    compute_per_category_metrics,
)
from evaluation.run_baseline import run_baseline  # noqa: E402
from evaluation.run_satyacheck import run_satyacheck  # noqa: E402

PROMPT_VERSION = "patram_prompts_v1.0"


def run_benchmark_suite(
    *,
    dataset_dir: Path,
    output_dir: Path,
    mode: str = "real",
    docs_per_category: int = 5,
) -> dict[str, Any]:
    """Generate dataset, run baseline & SatyaCheck, compute metrics, and write reports."""
    manifest = generate_benchmark_dataset(
        dataset_dir, docs_per_category=docs_per_category
    )
    settings = get_settings()
    adapter: PatramAdapter

    if mode == "fixture":
        adapter = FixtureTestAdapter(manifest.documents)
        run_mode = "FIXTURE_TEST_MODE_NOT_REAL_MODEL"
        model_version = "FIXTURE_TEST_MODE_NOT_REAL_MODEL"
        inference_config: dict[str, Any] = {
            "provider": "fixture_test_mode",
            "note": (
                "Synthetic fixture responses for pipeline verification ONLY; "
                "not real Patram 1.5."
            ),
        }
    else:
        adapter = get_patram_adapter(settings)
        health = adapter.health()
        if health.availability_state != "REAL MODEL AVAILABLE":
            raise RuntimeError(
                f"Real Patram 1.5 is not available ({health.availability_state}: {health.detail}). "
                "Pass --mode fixture to run the pipeline in clearly labelled test mode."
            )
        run_mode = "REAL_PATRAM"
        model_version = health.model_id
        inference_config = {
            "provider": settings.patram_provider,
            "model_id": settings.patram_model_id,
            "timeout_seconds": settings.patram_timeout_seconds,
            "max_retries": settings.patram_max_retries,
        }

    baseline_records = run_baseline(manifest, adapter)
    satyacheck_records = run_satyacheck(manifest, adapter)

    baseline_metrics = compute_metrics(baseline_records)
    satyacheck_metrics = compute_metrics(satyacheck_records)
    baseline_by_cat = compute_per_category_metrics(baseline_records)
    satyacheck_by_cat = compute_per_category_metrics(satyacheck_records)

    metadata = {
        "run_mode": run_mode,
        "model_version": model_version,
        "prompt_version": PROMPT_VERSION,
        "dataset_version": DATASET_VERSION,
        "run_timestamp": datetime.now(UTC).isoformat(),
        "total_documents": manifest.total_documents,
        "total_cases": manifest.total_cases,
        "inference_config": inference_config,
    }

    paths = write_benchmark_outputs(
        output_dir=output_dir,
        metadata=metadata,
        baseline_records=baseline_records,
        satyacheck_records=satyacheck_records,
        baseline_metrics=baseline_metrics,
        satyacheck_metrics=satyacheck_metrics,
        baseline_by_cat=baseline_by_cat,
        satyacheck_by_cat=satyacheck_by_cat,
    )
    return {
        "metadata": metadata,
        "baseline_metrics": baseline_metrics,
        "satyacheck_metrics": satyacheck_metrics,
        "paths": {k: str(v) for k, v in paths.items()},
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Run the SatyaCheck Silent Error Challenge Benchmark."
    )
    parser.add_argument(
        "--mode",
        choices=("real", "fixture"),
        default="real",
        help="Use 'real' for bharatgenai/Patram1.5-7B or 'fixture' for labelled test mode.",
    )
    parser.add_argument("--dataset-dir", type=Path, default=REPO_ROOT / "dataset")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=REPO_ROOT / "evaluation" / "reports" / "generated",
    )
    parser.add_argument("--docs-per-category", type=int, default=5)
    args = parser.parse_args()

    try:
        res = run_benchmark_suite(
            dataset_dir=args.dataset_dir,
            output_dir=args.output_dir,
            mode=args.mode,
            docs_per_category=args.docs_per_category,
        )
    except RuntimeError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print(f"Run Mode: {res['metadata']['run_mode']}")
    print(
        f"Documents: {res['metadata']['total_documents']} | "
        f"Cases: {res['metadata']['total_cases']}"
    )
    print(
        f"Baseline Silent Error Escape Rate:   "
        f"{res['baseline_metrics']['silent_error_escape_rate']}"
    )
    print(
        f"SatyaCheck Silent Error Escape Rate: "
        f"{res['satyacheck_metrics']['silent_error_escape_rate']}"
    )
    print(f"Report written to: {res['paths']['markdown_report']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
