"""Document ingestion, retrieval, page preview, and deletion endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, Path, Query, UploadFile, status
from fastapi.responses import FileResponse

from app.config import Settings, get_settings
from app.schemas.document import Document, DocumentDeleteResponse
from app.services.document_store import TempDocumentStore, get_document_store
from app.services.patram_client import get_patram_adapter
from app.utils.file_safety import FileSafetyError, FileSizeExceededError, validate_uuid

router = APIRouter(prefix="/api/v1/documents", tags=["documents"])


@router.post("", response_model=Document, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: Annotated[UploadFile, File(...)],
    settings: Annotated[Settings, Depends(get_settings)],
    store: Annotated[TempDocumentStore, Depends(get_document_store)],
    run_patram: Annotated[bool, Query()] = True,
) -> Document:
    """Validate, render, and optionally process a PDF/PNG/JPG/JPEG document."""
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file must include a filename.",
        )

    data = await file.read()
    adapter = get_patram_adapter(settings)

    try:
        return store.ingest(
            filename=file.filename,
            data=data,
            settings=settings,
            patram_adapter=adapter,
            run_patram=run_patram,
        )
    except FileSizeExceededError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=str(exc),
        ) from exc
    except FileSafetyError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.get("/{document_id}", response_model=Document)
def get_document(
    document_id: str,
    store: Annotated[TempDocumentStore, Depends(get_document_store)],
) -> Document:
    """Retrieve ingested document metadata and page list."""
    try:
        valid_id = validate_uuid(document_id, "document_id")
    except FileSafetyError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    doc = store.get(valid_id)
    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{valid_id}' not found or expired.",
        )
    return doc


@router.get("/{document_id}/pages/{page_number}")
def get_document_page_image(
    document_id: str,
    page_number: Annotated[int, Path(ge=1, le=1000)],
    store: Annotated[TempDocumentStore, Depends(get_document_store)],
) -> FileResponse:
    """Serve rendered page PNG safely from temporary storage."""
    try:
        valid_id = validate_uuid(document_id, "document_id")
    except FileSafetyError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    path = store.get_page_image_path(valid_id, page_number)
    if path is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Page {page_number} for document '{valid_id}' not found.",
        )
    return FileResponse(path=path, media_type="image/png")


@router.delete("/{document_id}", response_model=DocumentDeleteResponse)
def delete_document(
    document_id: str,
    store: Annotated[TempDocumentStore, Depends(get_document_store)],
) -> DocumentDeleteResponse:
    """Delete temporary document files and metadata."""
    try:
        valid_id = validate_uuid(document_id, "document_id")
    except FileSafetyError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    deleted = store.delete(valid_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{valid_id}' not found.",
        )
    return DocumentDeleteResponse(
        document_id=valid_id,
        deleted=True,
        detail="Temporary document files and metadata deleted.",
    )
