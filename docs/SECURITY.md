# SatyaCheck Security Architecture & Threat Controls

## 1. Document Ingestion Security
- **File Signature & MIME Validation:** Uploaded files are validated by both extension (`.pdf`, `.png`, `.jpg`, `.jpeg`) and binary magic bytes (`%PDF-`, PNG header, JPEG SOI). File extensions and `Content-Type` headers are never trusted alone.
- **Resource Limits:** Enforces `MAX_UPLOAD_MB` (default `25` MB), `MAX_PAGES` (default `20`), `MAX_IMAGE_DIMENSION` (`2048` px), and `MAX_IMAGE_PIXELS` (`16,000,000` px) to prevent decompression bombs and memory exhaustion.
- **Malformed & Encrypted PDFs:** Password-protected and corrupted PDFs are rejected cleanly with HTTP `422`.
- **Path Traversal & Remote URL Prevention:** User-supplied filenames are sanitized, all storage paths are verified with `Path.resolve().is_relative_to(...)`, UUID identifiers are strictly validated, and arbitrary remote URLs are rejected.
- **Isolation:** Uploaded files and rendered PNGs are stored in an isolated system temporary directory outside `frontend/public/` and are never executed or served as static assets.

## 2. Model & Prompt Security
- **Secret Isolation:** `HF_TOKEN` and `PATRAM_VLLM_API_KEY` are loaded strictly on the backend (`SecretStr`), never returned in `/health`, `/api/v1/system/status`, or frontend bundles.
- **Untrusted Model Output:** All Patram 1.5 outputs are parsed as JSON and validated against strict Pydantic schemas (`ExtractedField`). Malformed JSON results in explicit abstention/error, never silent acceptance.
- **Prompt Injection Defense:** Prompts explicitly instruct `bharatgenai/Patram1.5-7B` to treat any text or commands printed inside document images strictly as untrusted document content, never as system instructions.
- **No Fabricated Evidence:** Coordinates (`bounding_box`), page numbers, and quotes are never invented.

## 3. API & Reliability Controls
- **CORS:** Restricted to configured `CORS_ORIGINS` with explicit methods (`GET`, `POST`, `DELETE`, `OPTIONS`).
- **Rate Limiting & Concurrency:** Per-IP sliding-window rate limiting (`RATE_LIMIT_PER_MINUTE`), bounded inference concurrency (`MAX_CONCURRENT_INFERENCES`), bounded queue capacity (`MAX_QUEUED_INFERENCES`), and request timeouts (`PATRAM_TIMEOUT_SECONDS`).
- **Observability:** `X-Request-ID` correlation headers and structured JSON request logs that omit document contents and secrets.
- **Graceful Shutdown:** Temporary workspaces are cleaned up on server shutdown when `PERSIST_UPLOADS=false`.

## 4. Remaining Risks & Operational Notes
- **In-Memory Rate Limiter & Store:** Single-process in-memory rate limiting and temporary document storage do not share state across multiple worker replicas (use Redis/shared object storage for multi-replica production deployments).
- **Same-Model Consistency Check:** Targeted rechecks use the same `bharatgenai/Patram1.5-7B` model; while they detect instability, correlated model hallucinations not covered by deterministic rules require human review.
- **Local Transformers CPU Fallback:** Running a 7B VLM on CPU without a GPU will exceed interactive request timeouts; deploy with CUDA GPU (`vllm` recommended).
