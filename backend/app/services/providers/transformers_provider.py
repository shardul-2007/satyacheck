"""Local Hugging Face Transformers provider for bharatgenai/Patram1.5-7B.

Follows the official model card pattern:
- AutoProcessor.from_pretrained(..., trust_remote_code=True, token=HF_TOKEN)
- AutoModelForImageTextToText.from_pretrained(..., trust_remote_code=True, token=HF_TOKEN)
- model.eval() + torch.inference_mode()
- Single model instance initialized once per worker under a thread lock.
"""

from __future__ import annotations

import importlib.util
import threading
import time
import uuid
from pathlib import Path
from typing import Any

from PIL import Image

from app.schemas.health import PatramAdapterHealth
from app.schemas.verification import PatramRawResponse
from app.services.providers.base import PatramAdapter


class PatramStartupError(RuntimeError):
    """Raised when bharatgenai/Patram1.5-7B cannot be loaded at startup/warmup."""


class TransformersProvider(PatramAdapter):
    """Worker-singleton Hugging Face Transformers provider for Patram 1.5."""

    def __init__(
        self,
        model_id: str,
        hf_token: str | None = None,
        device: str = "auto",
        torch_dtype: str = "auto",
    ) -> None:
        self.model_id = model_id
        self._hf_token = hf_token
        self.device = device
        self.torch_dtype = torch_dtype

        self._lock = threading.Lock()
        self._processor: Any = None
        self._model: Any = None
        self._resolved_device: str | None = None
        self._loading: bool = False
        self._load_error: str | None = None

    @staticmethod
    def _dependencies_available() -> bool:
        return (
            importlib.util.find_spec("torch") is not None
            and importlib.util.find_spec("transformers") is not None
        )

    def _resolve_device_and_dtype(self, torch_mod: Any) -> tuple[str, Any]:
        cuda_available = bool(torch_mod.cuda.is_available())
        if self.device == "auto":
            target_device = "cuda:0" if cuda_available else "cpu"
        else:
            target_device = self.device

        if self.torch_dtype == "auto":
            if target_device.startswith("cuda") and cuda_available:
                dtype = (
                    torch_mod.bfloat16
                    if torch_mod.cuda.is_bf16_supported()
                    else torch_mod.float16
                )
            else:
                dtype = torch_mod.float32
        else:
            dtype = getattr(torch_mod, self.torch_dtype, torch_mod.float32)
        return target_device, dtype

    def _ensure_loaded(self) -> None:
        if self._model is not None and self._processor is not None:
            return
        with self._lock:
            if self._model is not None and self._processor is not None:
                return
            if not self._dependencies_available():
                self._load_error = (
                    "Missing 'torch' or 'transformers'. Install optional '[transformers]' extras."
                )
                raise PatramStartupError(self._load_error)

            self._loading = True
            self._load_error = None
            try:
                import torch
                from transformers import AutoModelForImageTextToText, AutoProcessor

                target_device, dtype = self._resolve_device_and_dtype(torch)

                processor = AutoProcessor.from_pretrained(
                    self.model_id,
                    trust_remote_code=True,
                    token=self._hf_token,
                )
                model = AutoModelForImageTextToText.from_pretrained(
                    self.model_id,
                    trust_remote_code=True,
                    torch_dtype=dtype,
                    device_map=target_device if target_device != "cpu" else None,
                    token=self._hf_token,
                )
                if target_device == "cpu":
                    model = model.to("cpu")
                model.eval()

                self._processor = processor
                self._model = model
                self._resolved_device = target_device
            except Exception as exc:
                self._load_error = f"Failed to load {self.model_id}: {type(exc).__name__}: {exc}"
                raise PatramStartupError(self._load_error) from exc
            finally:
                self._loading = False

    def health(self) -> PatramAdapterHealth:
        if not self._dependencies_available():
            return PatramAdapterHealth(
                provider="transformers",
                model_id=self.model_id,
                configured=True,
                reachable=False,
                availability_state="MODEL ERROR",
                status="MISSING_DEPENDENCIES",
                detail="Install optional '[transformers]' dependencies to run local Patram 1.5.",
            )
        if self._loading:
            return PatramAdapterHealth(
                provider="transformers",
                model_id=self.model_id,
                configured=True,
                reachable=False,
                availability_state="MODEL LOADING",
                status="LOADING",
                detail=f"Loading {self.model_id} into memory...",
            )
        if self._load_error is not None:
            return PatramAdapterHealth(
                provider="transformers",
                model_id=self.model_id,
                configured=True,
                reachable=False,
                availability_state="MODEL ERROR",
                status="FAILED",
                detail=self._load_error,
            )
        if self._model is not None and self._processor is not None:
            return PatramAdapterHealth(
                provider="transformers",
                model_id=self.model_id,
                configured=True,
                reachable=True,
                availability_state="REAL MODEL AVAILABLE",
                status="READY",
                detail=f"Loaded {self.model_id} on {self._resolved_device}.",
            )
        return PatramAdapterHealth(
            provider="transformers",
            model_id=self.model_id,
            configured=True,
            reachable=False,
            availability_state="MODEL NOT LOADED",
            status="NOT_LOADED",
            detail=(
                f"Transformers runtime ready; {self.model_id} is not loaded yet "
                "(lazy-load pending)."
            ),
        )

    def warmup(self) -> PatramAdapterHealth:
        self._ensure_loaded()
        return self.health()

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
            self._ensure_loaded()
            import torch

            with Image.open(image_path) as img:
                rgb_image = img.convert("RGB")

            if hasattr(self._processor, "apply_chat_template") and getattr(
                self._processor, "chat_template", None
            ):
                messages = [
                    {
                        "role": "user",
                        "content": [
                            {"type": "image", "image": rgb_image},
                            {"type": "text", "text": prompt},
                        ],
                    }
                ]
                formatted_prompt = self._processor.apply_chat_template(
                    messages, tokenize=False, add_generation_prompt=True
                )
                inputs = self._processor(
                    text=[formatted_prompt],
                    images=[rgb_image],
                    return_tensors="pt",
                )
            else:
                inputs = self._processor(
                    text=prompt,
                    images=rgb_image,
                    return_tensors="pt",
                )

            if self._resolved_device and hasattr(inputs, "to"):
                inputs = inputs.to(self._resolved_device)

            with torch.inference_mode():
                output_ids = self._model.generate(
                    **inputs,
                    do_sample=False,
                    max_new_tokens=max_new_tokens,
                )

            input_len = inputs["input_ids"].shape[-1] if "input_ids" in inputs else 0
            generated_ids = output_ids[:, input_len:] if input_len > 0 else output_ids
            decoded = self._processor.batch_decode(
                generated_ids, skip_special_tokens=True
            )[0].strip()

            latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
            return PatramRawResponse(
                request_id=request_id,
                model_id=self.model_id,
                provider="transformers",
                status="OK",
                raw_text=decoded,
                latency_ms=latency_ms,
                error_detail=None,
            )
        except Exception as exc:
            latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
            return PatramRawResponse(
                request_id=request_id,
                model_id=self.model_id,
                provider="transformers",
                status="ERROR",
                raw_text=None,
                latency_ms=latency_ms,
                error_detail=f"{type(exc).__name__}: {exc}",
            )
