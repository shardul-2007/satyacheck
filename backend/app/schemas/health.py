"""Health endpoint schemas."""

from typing import Literal

from pydantic import BaseModel

ModelAvailabilityState = Literal[
    "REAL MODEL AVAILABLE",
    "MODEL NOT CONFIGURED",
    "MODEL NOT LOADED",
    "MODEL LOADING",
    "MODEL ERROR",
]


class PatramAdapterHealth(BaseModel):
    """Non-sensitive status of the configured Patram 1.5 provider."""

    provider: Literal["none", "vllm", "transformers"]
    model_id: str
    configured: bool
    reachable: bool
    availability_state: ModelAvailabilityState
    status: Literal[
        "READY",
        "NOT_LOADED",
        "NOT_CONFIGURED",
        "LOADING",
        "FAILED",
        "UNREACHABLE",
        "MISSING_DEPENDENCIES",
        "ERROR",
    ]
    detail: str


class HealthResponse(BaseModel):
    """Top-level health response for GET /api/health."""

    status: Literal["ok", "degraded"]
    service: str
    version: str
    environment: str
    patram: PatramAdapterHealth
