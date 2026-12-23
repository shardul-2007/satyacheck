"""Explicit unconfigured provider for Patram 1.5 (never fakes inference)."""

import uuid
from pathlib import Path

from app.schemas.health import PatramAdapterHealth
from app.schemas.verification import PatramRawResponse
from app.services.providers.base import PatramAdapter


class UnconfiguredProvider(PatramAdapter):
    """Reports MODEL NOT CONFIGURED explicitly without simulating outputs."""

    def __init__(self, model_id: str) -> None:
        self.model_id = model_id

    def health(self) -> PatramAdapterHealth:
        return PatramAdapterHealth(
            provider="none",
            model_id=self.model_id,
            configured=False,
            reachable=False,
            availability_state="MODEL NOT CONFIGURED",
            status="NOT_CONFIGURED",
            detail="Set PATRAM_PROVIDER to 'vllm' or 'transformers' to enable Patram 1.5.",
        )

    def warmup(self) -> PatramAdapterHealth:
        return self.health()

    def infer(
        self,
        image_path: Path,
        prompt: str,
        *,
        max_new_tokens: int = 1024,
    ) -> PatramRawResponse:
        return PatramRawResponse(
            request_id=str(uuid.uuid4()),
            model_id=self.model_id,
            provider="none",
            status="NOT_CONFIGURED",
            raw_text=None,
            latency_ms=None,
            error_detail="MODEL NOT CONFIGURED: PATRAM_PROVIDER is set to 'none'.",
        )
