"""File validation, path-traversal prevention, and safe temporary workspace utilities."""

from __future__ import annotations

import re
import shutil
import tempfile
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

ALLOWED_EXTENSIONS: dict[str, str] = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}

_SAFE_NAME_RE = re.compile(r"[^A-Za-z0-9._-]+")


class FileSafetyError(ValueError):
    """Raised when an uploaded file fails safety, type, size, or path validation."""


class FileSizeExceededError(FileSafetyError):
    """Raised when an uploaded file exceeds the configured upload size limit."""


def sanitize_filename(filename: str) -> str:
    """Strip directory components and unsafe characters from a user-supplied filename."""
    if not filename or "://" in filename:
        raise FileSafetyError("Remote URLs or empty filenames are not permitted.")
    base = Path(filename).name
    cleaned = _SAFE_NAME_RE.sub("_", base).strip("._")
    if not cleaned:
        raise FileSafetyError("Filename contains no valid characters.")
    return cleaned


def resolve_safe_path(base_dir: Path, relative_name: str) -> Path:
    """Resolve a path strictly inside base_dir, preventing path traversal."""
    resolved_base = base_dir.resolve()
    candidate = (resolved_base / relative_name).resolve()
    if not candidate.is_relative_to(resolved_base) or candidate == resolved_base:
        raise FileSafetyError("Path traversal detected.")
    return candidate


def detect_magic_mime(header: bytes) -> str | None:
    """Identify supported document/image types (PDF, PNG, JPG/JPEG) by magic bytes."""
    if header.startswith(b"%PDF-"):
        return "application/pdf"
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if header.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    return None


def compute_sha256(data: bytes) -> str:
    """Return hex SHA-256 digest of raw bytes."""
    import hashlib

    return hashlib.sha256(data).hexdigest()


def validate_upload_bytes(
    filename: str, data: bytes, *, max_upload_mb: int = 25
) -> tuple[str, str]:
    """Validate filename, byte size, extension, and magic bytes.

    Returns (sanitized_filename, verified_mime_type).
    """
    safe_name = sanitize_filename(filename)
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise FileSafetyError(
            f"Unsupported file extension '{ext}'. Allowed: {sorted(ALLOWED_EXTENSIONS)}"
        )

    max_bytes = max_upload_mb * 1024 * 1024
    if not data:
        raise FileSafetyError("Uploaded file is empty.")
    if len(data) > max_bytes:
        raise FileSizeExceededError(
            f"File size ({len(data)} bytes) exceeds limit of {max_upload_mb} MB."
        )

    magic_mime = detect_magic_mime(data[:16])
    expected_mime = ALLOWED_EXTENSIONS[ext]
    if magic_mime != expected_mime:
        raise FileSafetyError(
            f"File content ({magic_mime or 'unknown'}) does not match extension '{ext}'."
        )
    return safe_name, expected_mime


def validate_uuid(value: str, label: str = "identifier") -> str:
    """Validate that an identifier is a canonical UUID string."""
    try:
        parsed = uuid.UUID(value)
    except (ValueError, AttributeError) as exc:
        raise FileSafetyError(f"Invalid {label}: must be a valid UUID.") from exc
    if str(parsed) != value.lower():
        raise FileSafetyError(f"Invalid {label}: malformed UUID format.")
    return str(parsed)


@contextmanager
def managed_upload_workspace(
    *, persist: bool = False, persist_dir: Path | None = None
) -> Iterator[Path]:
    """Provide a temporary workspace that is deleted unless persistence is enabled."""
    if persist and persist_dir is not None:
        persist_dir.mkdir(parents=True, exist_ok=True)
        workspace = Path(tempfile.mkdtemp(prefix="satya_", dir=str(persist_dir)))
        yield workspace
        return

    workspace = Path(tempfile.mkdtemp(prefix="satya_"))
    try:
        yield workspace
    finally:
        shutil.rmtree(workspace, ignore_errors=True)
