"""Benchmark summary and per-case results endpoints."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Annotated, Any

from fastapi import APIRouter, HTTPException, Query, status

router = APIRouter(prefix="/api/v1", tags=["benchmarks"])

_REPORTS_DIR = (
    Path(__file__).resolve().parents[4] / "evaluation" / "reports" / "generated"
)


@router.get("/benchmark/summary")
@router.get("/benchmarks/latest")
def get_benchmark_summary() -> dict[str, Any]:
    """Return the latest reproducible benchmark summary JSON."""
    summary_path = _REPORTS_DIR / "benchmark_summary.json"
    if not summary_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                "No benchmark report generated yet. "
                "Run `python -m evaluation.run_all` to generate reproducible metrics."
            ),
        )
    data = json.loads(summary_path.read_text(encoding="utf-8"))
    return dict(data)


@router.get("/benchmark/results")
def get_benchmark_results(
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
    category: Annotated[str | None, Query()] = None,
) -> dict[str, Any]:
    """Return paginated per-case benchmark results."""
    cases_path = _REPORTS_DIR / "per_case_results.json"
    if not cases_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No per-case benchmark results found. Run `python -m evaluation.run_all`.",
        )

    payload = json.loads(cases_path.read_text(encoding="utf-8"))
    satya_cases: list[dict[str, Any]] = payload.get("satyacheck_cases", [])
    if category:
        satya_cases = [c for c in satya_cases if c.get("category") == category]

    total = len(satya_cases)
    sliced = satya_cases[offset : offset + limit]
    return {
        "metadata": payload.get("metadata", {}),
        "total": total,
        "limit": limit,
        "offset": offset,
        "results": sliced,
    }
