# SatyaCheck Privacy & Data Retention Policy

## 1. Zero Sensitive Data in Benchmarks
- SatyaCheck benchmarks (`evaluation/` and `dataset/`) use **100% synthetic documents** generated programmatically.
- Never upload real personal, financial, identity, or medical documents for benchmark or demo runs.

## 2. Ephemeral Document Retention (Default)
- `PERSIST_UPLOADS=false` by default.
- **Raw uploaded files** are deleted immediately after page rendering completes.
- **Rendered page PNGs** are stored in an isolated system temporary directory solely for active preview/verification and are deleted:
  1. Immediately when the user clicks **Remove / Reset** (`DELETE /api/v1/documents/{document_id}`),
  2. Automatically upon retention TTL expiry (`DOCUMENT_RETENTION_SECONDS`, default `3600`s), or
  3. On backend shutdown.
- Local temporary storage is **not durable across server restarts**.

## 3. Minimal Logging & Telemetry
- Structured API logs record only `request_id`, HTTP `method`, `path`, `status_code`, and `latency_ms`.
- Document contents, extracted field values, and `HF_TOKEN` are **never** written to application logs.
- No unnecessary user profile or tracking data is collected.
