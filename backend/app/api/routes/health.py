"""Liveness, health, and /api/v1/system/status readiness endpoints."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse

from app.config import Settings, get_settings
from app.schemas.api_v1 import LivenessResponse, SystemStatusResponse
from app.schemas.health import HealthResponse
from app.services.patram_client import get_patram_adapter

router = APIRouter(tags=["health"])

_SUMMARY_PATH = (
    Path(__file__).resolve().parents[4]
    / "evaluation"
    / "reports"
    / "generated"
    / "benchmark_summary.json"
)


@router.get("/health", response_model=LivenessResponse)
def liveness_check(
    settings: Annotated[Settings, Depends(get_settings)],
) -> LivenessResponse:
    """Fast liveness probe (does not block on model inference)."""
    return LivenessResponse(
        status="alive",
        service=settings.app_name,
        version=settings.app_version,
    )


@router.get("/ready")
def readiness_check(
    settings: Annotated[Settings, Depends(get_settings)],
) -> JSONResponse:
    """Readiness probe: returns 200 only when REAL MODEL AVAILABLE, else 503."""
    adapter = get_patram_adapter(settings)
    patram_health = adapter.health()
    is_ready = patram_health.availability_state == "REAL MODEL AVAILABLE"
    return JSONResponse(
        status_code=status.HTTP_200_OK if is_ready else status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "ready": is_ready,
            "availability_state": patram_health.availability_state,
            "provider": patram_health.provider,
            "model_id": patram_health.model_id,
            "detail": patram_health.detail,
        },
    )


@router.get("/api/health", response_model=HealthResponse)
def health_check(
    settings: Annotated[Settings, Depends(get_settings)],
) -> HealthResponse:
    """Return service health and non-sensitive Patram 1.5 adapter readiness."""
    adapter = get_patram_adapter(settings)
    patram_health = adapter.health()
    overall_status: Literal["ok", "degraded"] = (
        "ok" if patram_health.reachable else "degraded"
    )
    return HealthResponse(
        status=overall_status,
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.satyacheck_env,
        patram=patram_health,
    )


@router.get("/api/status", response_model=SystemStatusResponse)
@router.get("/api/v1/system/status", response_model=SystemStatusResponse)
def system_status(
    settings: Annotated[Settings, Depends(get_settings)],
) -> SystemStatusResponse:
    """Readiness probe reporting Patram availability and last benchmark metadata."""
    adapter = get_patram_adapter(settings)
    patram_health = adapter.health()
    overall: Literal["ready", "degraded"] = (
        "ready" if patram_health.reachable else "degraded"
    )

    bench_available = False
    bench_mode: str | None = None
    bench_ts: str | None = None
    if _SUMMARY_PATH.exists():
        try:
            meta = json.loads(_SUMMARY_PATH.read_text(encoding="utf-8")).get(
                "metadata", {}
            )
            bench_available = True
            bench_mode = meta.get("run_mode")
            bench_ts = meta.get("run_timestamp")
        except (OSError, ValueError):
            pass

    return SystemStatusResponse(
        status=overall,
        environment=settings.satyacheck_env,
        patram=patram_health,
        last_benchmark_available=bench_available,
        last_benchmark_run_mode=bench_mode,
        last_benchmark_timestamp=bench_ts,
    )
