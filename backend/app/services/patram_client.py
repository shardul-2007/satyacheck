"""High-level Patram 1.5 client and worker-level provider registry.

Provides the 5 core Patram 1.5 operations:
1. Document page understanding
2. Question answering
3. Structured field extraction
4. Targeted recheck of a specific field
5. Uncertainty / abstention handling
"""

from __future__ import annotations

import json
import re
import threading
from collections.abc import Sequence
from pathlib import Path
from typing import Any

from app.config import Settings
from app.prompts.patram_prompts import (
    build_page_understanding_prompt,
    build_qa_prompt,
    build_structured_extraction_prompt,
    build_targeted_recheck_prompt,
)
from app.schemas.extraction import (
    ExtractedDataType,
    ExtractedField,
    ExtractionMethod,
    PageUnderstandingResult,
    QuestionAnswerResult,
    StructuredExtractionResult,
    TargetedFieldRecheckResult,
)
from app.schemas.verification import EvidenceLocatorStatus
from app.services.providers import (
    PatramAdapter,
    TransformersProvider,
    UnconfiguredProvider,
    VLLMProvider,
)

__all__ = [
    "PatramAdapter",
    "PatramClient",
    "create_patram_adapter",
    "get_patram_adapter",
    "reset_patram_adapter_cache",
]

_ABSTENTION_MARKERS = (
    "i don't know",
    "i do not know",
    "cannot determine",
    "not visible",
    "illegible",
    "unreadable",
    "not present",
    "missing",
    "abstain",
)

_VALID_DATA_TYPES: set[str] = {
    "string",
    "number",
    "currency",
    "date",
    "identifier",
    "boolean",
    "unknown",
}

_ADAPTER_LOCK = threading.Lock()
_CACHED_ADAPTER: PatramAdapter | None = None
_CACHED_KEY: tuple[object, ...] | None = None


def create_patram_adapter(settings: Settings) -> PatramAdapter:
    """Create a fresh PatramAdapter instance from settings."""
    if settings.patram_provider == "vllm":
        api_key = (
            settings.patram_vllm_api_key.get_secret_value()
            if settings.patram_vllm_api_key is not None
            else None
        )
        return VLLMProvider(
            model_id=settings.patram_vllm_model_name or settings.patram_model_id,
            base_url=settings.patram_vllm_base_url,
            api_key=api_key,
            timeout_seconds=settings.patram_timeout_seconds,
            max_retries=settings.patram_max_retries,
        )
    if settings.patram_provider == "transformers":
        token = (
            settings.hf_token.get_secret_value()
            if settings.hf_token is not None
            else None
        )
        return TransformersProvider(
            model_id=settings.patram_model_id,
            hf_token=token,
            device=settings.patram_device,
            torch_dtype=settings.patram_torch_dtype,
        )
    return UnconfiguredProvider(model_id=settings.patram_model_id)


def get_patram_adapter(settings: Settings) -> PatramAdapter:
    """Return a worker-singleton PatramAdapter (never loads a second model per request)."""
    global _CACHED_ADAPTER, _CACHED_KEY
    key = (
        settings.patram_provider,
        settings.patram_model_id,
        settings.patram_vllm_base_url,
        settings.patram_vllm_model_name,
        settings.patram_device,
        settings.patram_torch_dtype,
    )
    with _ADAPTER_LOCK:
        if _CACHED_ADAPTER is None or _CACHED_KEY != key:
            _CACHED_ADAPTER = create_patram_adapter(settings)
            _CACHED_KEY = key
        return _CACHED_ADAPTER


def reset_patram_adapter_cache() -> None:
    """Clear cached worker adapter (intended for tests)."""
    global _CACHED_ADAPTER, _CACHED_KEY
    with _ADAPTER_LOCK:
        _CACHED_ADAPTER = None
        _CACHED_KEY = None


def _strip_json_fences(raw_text: str) -> str:
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(.*?)\s*```", cleaned, flags=re.DOTALL)
    if fence_match:
        return fence_match.group(1).strip()
    return cleaned


def _parse_json_object(raw_text: str | None) -> tuple[dict[str, Any] | None, str | None]:
    if not raw_text or not raw_text.strip():
        return None, "Empty model response."
    candidate = _strip_json_fences(raw_text)
    try:
        parsed = json.loads(candidate)
    except json.JSONDecodeError as exc:
        return None, f"Invalid JSON from model: {exc}"
    if not isinstance(parsed, dict):
        return None, "Model JSON output must be an object."
    return parsed, None


def _detect_abstention(
    value: Any, explicit_abstained: Any, raw_text: str | None = None
) -> bool:
    if bool(explicit_abstained):
        return True
    if value is None:
        return True
    if isinstance(value, str):
        stripped = value.strip().lower()
        if not stripped:
            return True
        if any(marker in stripped for marker in _ABSTENTION_MARKERS):
            return True
    if raw_text and any(marker in raw_text.lower() for marker in _ABSTENTION_MARKERS):
        return value is None
    return False


def _sanitize_bounding_box(raw_box: Any) -> list[float] | None:
    """Accept bounding boxes ONLY if genuinely returned as 4 valid floats in [0, 1]."""
    if not isinstance(raw_box, list) or len(raw_box) != 4:
        return None
    try:
        coords = [float(c) for c in raw_box]
    except (TypeError, ValueError):
        return None
    if all(0.0 <= c <= 1.0 for c in coords):
        return coords
    return None


def _to_extracted_field(
    item: dict[str, Any],
    *,
    default_field_name: str,
    default_page: int,
    method: ExtractionMethod,
) -> ExtractedField:
    value = item.get("value")
    normalized_value = item.get("normalized_value")
    raw_type = str(item.get("data_type", "unknown")).lower()
    data_type: ExtractedDataType = (
        raw_type if raw_type in _VALID_DATA_TYPES else "unknown"  # type: ignore[assignment]
    )

    abstained = _detect_abstention(value, item.get("model_abstained", False))
    if abstained:
        value = None
        normalized_value = None

    quote = item.get("evidence_quote")
    evidence_quote = str(quote).strip() if isinstance(quote, str) and quote.strip() else None
    evidence_status: EvidenceLocatorStatus = (
        "AVAILABLE" if evidence_quote is not None else "UNAVAILABLE"
    )

    raw_page = item.get("source_page", default_page)
    source_page = raw_page if isinstance(raw_page, int) and raw_page >= 1 else default_page

    return ExtractedField(
        field_name=str(item.get("field_name") or default_field_name),
        value=value,
        normalized_value=normalized_value,
        data_type=data_type,
        source_page=source_page,
        evidence_quote=evidence_quote,
        evidence_status=evidence_status,
        model_abstained=abstained,
        ambiguity_flag=bool(item.get("ambiguity_flag", False)),
        ambiguity_reason=(
            str(item["ambiguity_reason"])
            if item.get("ambiguity_reason") is not None
            else None
        ),
        extraction_method=method,
        bounding_box=_sanitize_bounding_box(item.get("bounding_box")),
    )


def _abstained_field(
    field_name: str,
    page_number: int,
    method: ExtractionMethod,
    reason: str | None = None,
) -> ExtractedField:
    return ExtractedField(
        field_name=field_name,
        value=None,
        normalized_value=None,
        data_type="unknown",
        source_page=page_number,
        evidence_quote=None,
        evidence_status="UNAVAILABLE",
        model_abstained=True,
        ambiguity_flag=reason is not None,
        ambiguity_reason=reason,
        extraction_method=method,
        bounding_box=None,
    )


class PatramClient:
    """Orchestrates grounded Patram 1.5 inference operations over a PatramAdapter."""

    def __init__(self, adapter: PatramAdapter) -> None:
        self.adapter = adapter

    def understand_page(
        self, image_path: Path, page_number: int = 1
    ) -> PageUnderstandingResult:
        """Operation 1: Document page understanding."""
        prompt = build_page_understanding_prompt(page_number)
        raw = self.adapter.infer(image_path, prompt, max_new_tokens=1024)
        if raw.status != "OK":
            return PageUnderstandingResult(
                page_number=page_number,
                model_abstained=True,
                ambiguity_flags=[raw.error_detail or raw.status],
                raw_response=raw,
            )

        parsed, err = _parse_json_object(raw.raw_text)
        if parsed is None:
            return PageUnderstandingResult(
                page_number=page_number,
                model_abstained=True,
                ambiguity_flags=[err or "Unparseable model output."],
                raw_response=raw,
            )

        return PageUnderstandingResult(
            page_number=page_number,
            document_type=parsed.get("document_type"),
            detected_languages=[
                str(x) for x in (parsed.get("detected_languages") or [])
            ],
            summary=parsed.get("summary"),
            raw_text_blocks=[str(x) for x in (parsed.get("raw_text_blocks") or [])],
            ambiguity_flags=[str(x) for x in (parsed.get("ambiguity_flags") or [])],
            model_abstained=bool(parsed.get("model_abstained", False)),
            raw_response=raw,
        )

    def answer_question(
        self, image_path: Path, question: str, page_number: int = 1
    ) -> QuestionAnswerResult:
        """Operation 2: Grounded visual question answering."""
        prompt = build_qa_prompt(question, page_number)
        raw = self.adapter.infer(image_path, prompt, max_new_tokens=512)
        if raw.status != "OK":
            return QuestionAnswerResult(
                question=question,
                answer_field=_abstained_field(
                    "qa_answer", page_number, "patram_qa", raw.error_detail or raw.status
                ),
                raw_response=raw,
            )

        parsed, err = _parse_json_object(raw.raw_text)
        if parsed is None:
            return QuestionAnswerResult(
                question=question,
                answer_field=_abstained_field("qa_answer", page_number, "patram_qa", err),
                raw_response=raw,
            )

        field = _to_extracted_field(
            parsed,
            default_field_name="qa_answer",
            default_page=page_number,
            method="patram_qa",
        )
        return QuestionAnswerResult(
            question=question,
            answer_field=field,
            raw_response=raw,
        )

    def extract_structured_fields(
        self, image_path: Path, fields: Sequence[str], page_number: int = 1
    ) -> StructuredExtractionResult:
        """Operation 3: Structured field extraction."""
        prompt = build_structured_extraction_prompt(fields, page_number)
        raw = self.adapter.infer(image_path, prompt, max_new_tokens=1536)
        if raw.status != "OK":
            return StructuredExtractionResult(
                page_number=page_number,
                fields=[],
                parse_error=raw.error_detail or raw.status,
                raw_response=raw,
            )

        parsed, err = _parse_json_object(raw.raw_text)
        if parsed is None:
            return StructuredExtractionResult(
                page_number=page_number,
                fields=[],
                parse_error=err,
                raw_response=raw,
            )

        raw_fields = parsed.get("fields")
        if not isinstance(raw_fields, list):
            return StructuredExtractionResult(
                page_number=page_number,
                fields=[],
                parse_error="Model JSON missing 'fields' list.",
                raw_response=raw,
            )

        extracted = [
            _to_extracted_field(
                item,
                default_field_name="unknown_field",
                default_page=page_number,
                method="patram_structured",
            )
            for item in raw_fields
            if isinstance(item, dict)
        ]
        return StructuredExtractionResult(
            page_number=page_number,
            fields=extracted,
            parse_error=None,
            raw_response=raw,
        )

    def recheck_field(
        self,
        image_path: Path,
        field_name: str,
        primary_value: str | float | int | bool | None,
        page_number: int = 1,
    ) -> TargetedFieldRecheckResult:
        """Operation 4 & 5: Independent targeted recheck with uncertainty handling."""
        prompt = build_targeted_recheck_prompt(field_name, page_number)
        raw = self.adapter.infer(image_path, prompt, max_new_tokens=512)
        if raw.status != "OK":
            return TargetedFieldRecheckResult(
                field_name=field_name,
                primary_value=primary_value,
                recheck_field=_abstained_field(
                    field_name,
                    page_number,
                    "patram_recheck",
                    raw.error_detail or raw.status,
                ),
                agrees_with_primary=None,
                raw_response=raw,
            )

        parsed, err = _parse_json_object(raw.raw_text)
        if parsed is None:
            return TargetedFieldRecheckResult(
                field_name=field_name,
                primary_value=primary_value,
                recheck_field=_abstained_field(
                    field_name, page_number, "patram_recheck", err
                ),
                agrees_with_primary=None,
                raw_response=raw,
            )

        recheck_field = _to_extracted_field(
            parsed,
            default_field_name=field_name,
            default_page=page_number,
            method="patram_recheck",
        )

        agrees: bool | None = None
        if not recheck_field.model_abstained and primary_value is not None:
            recheck_cmp = (
                recheck_field.normalized_value
                if recheck_field.normalized_value is not None
                else recheck_field.value
            )
            agrees = str(recheck_cmp).strip().lower() == str(primary_value).strip().lower()

        return TargetedFieldRecheckResult(
            field_name=field_name,
            primary_value=primary_value,
            recheck_field=recheck_field,
            agrees_with_primary=agrees,
            raw_response=raw,
        )
