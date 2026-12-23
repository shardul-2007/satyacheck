"""OpenAI-compatible vLLM provider for bharatgenai/Patram1.5-7B."""

from __future__ import annotations

import base64
import time
import uuid
from pathlib import Path
from typing import Any

import httpx

from app.schemas.health import PatramAdapterHealth
from app.schemas.verification import PatramRawResponse
from app.services.providers.base import PatramAdapter


class VLLMProvider(PatramAdapter):
    """Calls an OpenAI-compatible vLLM server serving bharatgenai/Patram1.5-7B."""

    def __init__(
        self,
        model_id: str,
        base_url: str,
        api_key: str | None = None,
        timeout_seconds: float = 120.0,
        max_retries: int = 2,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.model_id = model_id
        self.base_url = base_url.rstrip("/")
        self._api_key = api_key
        self.timeout_seconds = timeout_seconds
        self.max_retries = max(0, max_retries)
        self._transport = transport

    def _headers(self) -> dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if self._api_key:
            headers["Authorization"] = f"Bearer {self._api_key}"
        return headers

    def _client(self, timeout: float) -> httpx.Client:
        return httpx.Client(timeout=timeout, transport=self._transport)

    def health(self) -> PatramAdapterHealth:
        try:
            with self._client(timeout=5.0) as client:
                resp = client.get(f"{self.base_url}/models", headers=self._headers())
            if resp.status_code == 200:
                return PatramAdapterHealth(
                    provider="vllm",
                    model_id=self.model_id,
                    configured=True,
                    reachable=True,
                    availability_state="REAL MODEL AVAILABLE",
                    status="READY",
                    detail="vLLM OpenAI-compatible endpoint is reachable.",
                )
            return PatramAdapterHealth(
                provider="vllm",
                model_id=self.model_id,
                configured=True,
                reachable=False,
                availability_state="MODEL ERROR",
                status="UNREACHABLE",
                detail=f"vLLM endpoint returned HTTP {resp.status_code}.",
            )
        except httpx.HTTPError as exc:
            return PatramAdapterHealth(
                provider="vllm",
                model_id=self.model_id,
                configured=True,
                reachable=False,
                availability_state="MODEL ERROR",
                status="UNREACHABLE",
                detail=f"vLLM endpoint unreachable: {type(exc).__name__}",
            )

    def warmup(self) -> PatramAdapterHealth:
        return self.health()

    @staticmethod
    def _encode_image_data_url(image_path: Path) -> str:
        raw_bytes = image_path.read_bytes()
        b64 = base64.b64encode(raw_bytes).decode("ascii")
        suffix = image_path.suffix.lower().lstrip(".")
        mime = "image/jpeg" if suffix in ("jpg", "jpeg") else f"image/{suffix or 'png'}"
        return f"data:{mime};base64,{b64}"

    @staticmethod
    def _extract_content(payload: Any) -> str:
        if not isinstance(payload, dict):
            raise ValueError("vLLM response JSON must be an object.")
        choices = payload.get("choices")
        if not isinstance(choices, list) or not choices:
            raise ValueError("vLLM response missing non-empty 'choices' list.")
        first = choices[0]
        if not isinstance(first, dict):
            raise ValueError("vLLM choice entry is not an object.")
        message = first.get("message")
        if not isinstance(message, dict):
            raise ValueError("vLLM choice missing 'message' object.")
        content = message.get("content")
        if not isinstance(content, str) or not content.strip():
            raise ValueError("vLLM message 'content' must be a non-empty string.")
        return content.strip()

    def infer(
        self,
        image_path: Path,
        prompt: str,
        *,
        max_new_tokens: int = 1024,
    ) -> PatramRawResponse:
        request_id = str(uuid.uuid4())
        start = time.perf_counter()

        try:
            data_url = self._encode_image_data_url(image_path)
        except OSError as exc:
            return PatramRawResponse(
                request_id=request_id,
                model_id=self.model_id,
                provider="vllm",
                status="ERROR",
                raw_text=None,
                latency_ms=0.0,
                error_detail=f"Failed to read image: {exc}",
            )

        body = {
            "model": self.model_id,
            "temperature": 0.0,
            "max_tokens": max_new_tokens,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "image_url", "image_url": {"url": data_url}},
                        {"type": "text", "text": prompt},
                    ],
                }
            ],
        }

        last_error: str = "Unknown vLLM error"
        last_status: str = "ERROR"

        for attempt in range(self.max_retries + 1):
            try:
                with self._client(timeout=self.timeout_seconds) as client:
                    resp = client.post(
                        f"{self.base_url}/chat/completions",
                        headers=self._headers(),
                        json=body,
                    )
                if resp.status_code == 200:
                    content = self._extract_content(resp.json())
                    latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
                    return PatramRawResponse(
                        request_id=request_id,
                        model_id=self.model_id,
                        provider="vllm",
                        status="OK",
                        raw_text=content,
                        latency_ms=latency_ms,
                        error_detail=None,
                    )

                last_error = f"HTTP {resp.status_code} from vLLM endpoint."
                last_status = "MODEL_UNAVAILABLE"
                # Do not retry client 4xx errors other than 429
                if 400 <= resp.status_code < 500 and resp.status_code != 429:
                    break
            except httpx.TimeoutException:
                last_error = f"Request timed out after {self.timeout_seconds}s."
                last_status = "TIMEOUT"
            except (httpx.HTTPError, ValueError) as exc:
                last_error = f"{type(exc).__name__}: {exc}"
                last_status = "ERROR"

            if attempt < self.max_retries:
                time.sleep(min(2.0**attempt * 0.25, 2.0))

        latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
        return PatramRawResponse(
            request_id=request_id,
            model_id=self.model_id,
            provider="vllm",
            status=last_status,  # type: ignore[arg-type]
            raw_text=None,
            latency_ms=latency_ms,
            error_detail=last_error,
        )
