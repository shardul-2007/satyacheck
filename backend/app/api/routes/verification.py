"""Extraction, verification, and audit report endpoints under /api/v1."""

from __future__ import annotations

import asyncio
import threading
import time
from pathlib import Path
from typing import Annotated

import anyio
from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.config import Settings, get_settings
from app.schemas.api_v1 import (
    ExtractRequest,
    ExtractResponse,
    FieldResult,
    ProcessingMetadata,
    VerificationReportResponse,
    VerifyRequest,
    VerifyResponse,
)
from app.schemas.extraction import ExtractedField
from app.schemas.verification import PageArtifact, PatramRawResponse, VerificationAuditReport
from app.services.audit_service import AuditService
from app.services.document_store import TempDocumentStore, get_document_store
from app.services.extraction_service import ExtractionService
from app.services.patram_client import PatramClient, get_patram_adapter
from app.services.providers.base import PatramAdapter
from app.services.verification_service import VerificationService
from app.utils.file_safety import FileSafetyError, validate_uuid

router = APIRouter(prefix="/api/v1", tags=["verification"])

_AUDIT_SERVICE = AuditService()
_VERIFY_LOCK = threading.Lock()
_VERIFY_STORE: dict[str, VerifyResponse] = {}
_SEMAPHORE_LOCK = threading.Lock()
_INFERENCE_SEMAPHORE: asyncio.Semaphore | None = None
_INFERENCE_SEMAPHORE_LIMIT: int | None = None
_QUEUE_IN_FLIGHT: int = 0

TEMPLATE_FIELDS: dict[str, list[str]] = {
    "invoice": [
        "invoice_number",
        "invoice_date",
        "due_date",
        "vendor_name",
        "subtotal",
        "tax_amount",
        "discount",
        "grand_total",
        "amount_in_words",
    ],
    "form": [
        "applicant_name",
        "reference_number",
        "issue_date",
        "signature_present",
        "stamp_present",
    ],
}


def get_audit_service() -> AuditService:
    return _AUDIT_SERVICE


def _get_semaphore(limit: int) -> asyncio.Semaphore:
    global _INFERENCE_SEMAPHORE, _INFERENCE_SEMAPHORE_LIMIT
    with _SEMAPHORE_LOCK:
        if _INFERENCE_SEMAPHORE is None or _INFERENCE_SEMAPHORE_LIMIT != limit:
            _INFERENCE_SEMAPHORE = asyncio.Semaphore(max(1, limit))
            _INFERENCE_SEMAPHORE_LIMIT = limit
        return _INFERENCE_SEMAPHORE


def _run_extraction_sync(
    *,
    adapter: PatramAdapter,
    pages: list[PageArtifact],
    question: str | None,
    template: str,
    selected_fields: list[str],
) -> tuple[list[ExtractedField], list[PatramRawResponse]]:
    all_fields: list[ExtractedField] = []
    raw_responses: list[PatramRawResponse] = []

    if question and question.strip():
        client = PatramClient(adapter)
        for p in pages:
            qa = client.answer_question(
                Path(p.image_path), question.strip(), page_number=p.page_number
            )
            all_fields.append(qa.answer_field)
            raw_responses.append(qa.raw_response)
    else:
        target_fields = (
            selected_fields
            if template == "custom" and selected_fields
            else TEMPLATE_FIELDS.get(template, TEMPLATE_FIELDS["invoice"])
        )
        extractor = ExtractionService(adapter)
        for ext in extractor.extract(pages, target_fields):
            all_fields.extend(ext.fields)
            raw_responses.append(ext.raw_response)

    return all_fields, raw_responses


def _to_verify_response(
    *,
    report: VerificationAuditReport,
    extracted_fields: list[ExtractedField],
    model_status: str,
    provider: str,
    verification_mode: str,
    request_id: str,
    latency_ms: float,
) -> VerifyResponse:
    field_results = [
        FieldResult(
            field_name=f.field_name,
            original_answer=f.original_patram_value,
            normalized_answer=f.original_normalized_value,
            source_page=f.evidence.source_page,
            evidence_quote=f.evidence.evidence_quote,
            evidence_status=f.qualitative_evidence_status,
            targeted_recheck=f.targeted_recheck,
            rule_results=f.rule_results,
            decision=f.decision,
            explanation=f.decision_explanation,
        )
        for f in report.fields
    ]
    return VerifyResponse(
        verification_id=report.audit_id,
        document_id=report.document_id,
        model_status=model_status,  # type: ignore[arg-type]
        original_extraction=extracted_fields,
        field_results=field_results,
        overall_decision=report.trust_status,
        summary_counts=report.summary_counts,
        rule_evaluations=report.rule_evaluations,
        processing_metadata=ProcessingMetadata(
            request_id=request_id,
            model_id=report.model_id,
            provider=provider,
            verification_mode=verification_mode,  # type: ignore[arg-type]
            latency_ms=latency_ms,
            created_at=report.created_at,
        ),
    )


@router.post("/documents/{document_id}/extract", response_model=ExtractResponse)
async def extract_document(
    document_id: str,
    req: ExtractRequest,
    settings: Annotated[Settings, Depends(get_settings)],
    store: Annotated[TempDocumentStore, Depends(get_document_store)],
) -> ExtractResponse:
    """Run Patram 1.5 extraction only (without verification) on an uploaded document."""
    pages = store.get_page_artifacts(document_id)
    if pages is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{document_id}' not found or expired.",
        )

    adapter = get_patram_adapter(settings)
    health = adapter.health()
    if health.availability_state != "REAL MODEL AVAILABLE":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"{health.availability_state}: {health.detail}",
        )

    sem = _get_semaphore(settings.max_concurrent_inferences)
    t0 = time.perf_counter()
    try:
        async with sem:
            fields, _ = await asyncio.wait_for(
                anyio.to_thread.run_sync(
                    lambda: _run_extraction_sync(
                        adapter=adapter,
                        pages=pages,
                        question=req.question,
                        template=req.extraction_template,
                        selected_fields=req.selected_fields,
                    )
                ),
                timeout=settings.patram_timeout_seconds,
            )
    except TimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=f"Patram inference timed out after {settings.patram_timeout_seconds}s.",
        ) from exc

    return ExtractResponse(
        document_id=document_id,
        model_status=health.availability_state,
        extracted_fields=fields,
        latency_ms=round((time.perf_counter() - t0) * 1000.0, 2),
    )


@router.post("/documents/{document_id}/verify", response_model=VerifyResponse)
async def verify_document(
    document_id: str,
    req: VerifyRequest,
    request: Request,
    settings: Annotated[Settings, Depends(get_settings)],
    store: Annotated[TempDocumentStore, Depends(get_document_store)],
    audit_service: Annotated[AuditService, Depends(get_audit_service)],
) -> VerifyResponse:
    """Run Patram 1.5 extraction + full SatyaCheck verification pipeline."""
    if req.document_id != document_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Path document_id does not match request body document_id.",
        )

    try:
        valid_doc_id = validate_uuid(document_id, "document_id")
    except FileSafetyError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    pages = store.get_page_artifacts(valid_doc_id)
    if pages is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{document_id}' not found or expired.",
        )

    adapter = get_patram_adapter(settings)
    health = adapter.health()
    if health.availability_state != "REAL MODEL AVAILABLE":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"{health.availability_state}: {health.detail}",
        )

    global _QUEUE_IN_FLIGHT
    with _SEMAPHORE_LOCK:
        if _QUEUE_IN_FLIGHT >= settings.max_queued_inferences:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Inference queue is at capacity. Please retry shortly.",
            )
        _QUEUE_IN_FLIGHT += 1

    sem = _get_semaphore(settings.max_concurrent_inferences)
    t0 = time.perf_counter()

    def _run_full_pipeline() -> tuple[list[ExtractedField], VerificationAuditReport]:
        extracted, raws = _run_extraction_sync(
            adapter=adapter,
            pages=pages,
            question=req.question,
            template=req.extraction_template,
            selected_fields=req.selected_fields,
        )
        verifier = VerificationService(adapter=adapter, audit_service=audit_service)
        report = verifier.verify_fields(
            document_id=valid_doc_id,
            model_id=health.model_id,
            fields=extracted,
            pages=pages,
            raw_patram_responses=raws,
        )
        return extracted, report

    try:
        async with sem:
            extracted_fields, report = await asyncio.wait_for(
                anyio.to_thread.run_sync(_run_full_pipeline),
                timeout=settings.patram_timeout_seconds,
            )
    except TimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=f"Verification timed out after {settings.patram_timeout_seconds}s.",
        ) from exc
    finally:
        with _SEMAPHORE_LOCK:
            _QUEUE_IN_FLIGHT = max(0, _QUEUE_IN_FLIGHT - 1)

    latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    req_id = str(getattr(request.state, "request_id", report.audit_id))
    verify_resp = _to_verify_response(
        report=report,
        extracted_fields=extracted_fields,
        model_status=health.availability_state,
        provider=health.provider,
        verification_mode=req.verification_mode,
        request_id=req_id,
        latency_ms=latency_ms,
    )
    with _VERIFY_LOCK:
        _VERIFY_STORE[verify_resp.verification_id] = verify_resp
    return verify_resp


@router.get("/verifications/{verification_id}", response_model=VerifyResponse)
def get_verification(verification_id: str) -> VerifyResponse:
    """Retrieve a stored VerifyResponse by verification_id."""
    with _VERIFY_LOCK:
        item = _VERIFY_STORE.get(verification_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Verification '{verification_id}' not found.",
        )
    return item


@router.get(
    "/verifications/{verification_id}/report",
    response_model=VerificationReportResponse,
)
def get_verification_report(verification_id: str) -> VerificationReportResponse:
    """Return an exportable Markdown + JSON audit report for a verification."""
    with _VERIFY_LOCK:
        item = _VERIFY_STORE.get(verification_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Verification '{verification_id}' not found.",
        )

    lines = [
        "# SatyaCheck Verification Audit Report",
        "",
        f"- **Verification ID:** `{item.verification_id}`",
        f"- **Document ID:** `{item.document_id}`",
        f"- **Overall Decision:** `{item.overall_decision}`",
        f"- **Model:** `{item.processing_metadata.model_id}` (`{item.model_status}`)",
        "",
        "## Field Results",
        "",
        "| Field | Decision | Original Answer | Evidence Status | Source Page |",
        "| :--- | :--- | :--- | :--- | :---: |",
    ]
    for f in item.field_results:
        page_str = f"Page {f.source_page}" if f.source_page is not None else "Unavailable"
        lines.append(
            f"| `{f.field_name}` | `{f.decision}` | `{f.original_answer}` "
            f"| `{f.evidence_status}` | {page_str} |"
        )

    return VerificationReportResponse(
        verification_id=item.verification_id,
        document_id=item.document_id,
        overall_decision=item.overall_decision,
        markdown_report="\n".join(lines) + "\n",
        json_payload=item,
    )
