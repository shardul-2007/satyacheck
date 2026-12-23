# SatyaCheck Technical Architecture

**Project:** SatyaCheck — The Trust Layer for Patram 1.5  
**Competition:** BharatGen Patram Innovision Hackathon 2026 (Track 3: Zero Silent Errors)  
**Target Model:** `bharatgenai/Patram1.5-7B`

---

## 1. Design Philosophy

SatyaCheck is a **modular verification architecture** wrapped around BharatGen's `bharatgenai/Patram1.5-7B` vision-language model. Its primary invariant is **separation of concerns between generation and verification**:

1. **Patram 1.5 generates candidate extractions and raw answers** by reading rendered document page images.
2. **SatyaCheck never treats a model output or model confidence score as proof.**
3. **Verification is independent, deterministic where possible, and evidence-grounded.**
4. **If evidence is missing, blurred, ambiguous, or conflicting, SatyaCheck abstains or flags** instead of passing a silent error downstream.
5. **Inference provider independence:** The verification pipeline depends only on the `PatramAdapter` interface, allowing `TransformersAdapter` or `VLLMAdapter` (or future Patram serving backends) to be swapped without rewriting verification logic.

---

## 2. High-Level System Diagram

```mermaid
flowchart LR
    UI["Next.js App Router UI<br/>(Document Viewer + Audit Report)"] -->|HTTP/JSON| API["FastAPI Backend<br/>(api/routes)"]

    subgraph Backend["SatyaCheck Backend"]
        API --> DocProc["document_processor.py<br/>(PDF/Image -> Page PNGs + Quality)"]
        DocProc --> Extract["extraction_service.py<br/>(Primary Patram Pass)"]
        Extract --> Client["patram_client.py<br/>(PatramAdapter Interface)"]

        Client -->|Option A| VLLM["VLLMAdapter<br/>(OpenAI-compatible vLLM)"]
        Client -->|Option B| HF["TransformersAdapter<br/>(Local bharatgenai/Patram1.5-7B)"]

        Extract --> Verify["verification_service.py<br/>(Orchestrator)"]
        Verify --> Evidence["evidence_service.py<br/>(Locator & Grounding Check)"]
        Verify --> Recheck["targeted_recheck.py<br/>(High-Risk Independent Recheck)"]
        Verify --> Rules["rule_engine.py<br/>(Deterministic Validators)"]
        Verify --> Decision["decision_engine.py<br/>(Verdict & Abstention Policy)"]
        Decision --> Audit["audit_service.py<br/>(Evidence-Backed Audit Report)"]
    end

    Audit --> API
```

---

## 3. End-to-End Flows

### 3.1 Upload Flow
1. Frontend uploads a PDF or image (`PNG`, `JPG`, `JPEG`) via `POST /api/v1/documents` (size bounded by `MAX_UPLOAD_MB`).
2. Backend validates file magic bytes/MIME type, assigns a `document_id`, computes `file_sha256`, and stores rendered page PNGs in an isolated temporary directory outside `frontend/public/`.
3. **MVP Storage Note:** Local temporary storage and the in-memory document index are **not durable across server restarts**; raw uploads are deleted immediately after rendering, and rendered pages are deleted on `DELETE /api/v1/documents/{document_id}` or retention expiry.
4. No real personal, financial, identity, or medical documents are used in benchmarks or committed to Git.

### 3.2 Page Rendering (`services/document_processor.py`)
1. PDFs are rendered page-by-page to RGB PNG images at `RENDER_DPI` (default `200` DPI) using **PyMuPDF (`fitz`)**.
2. Single/multi-page raster images are normalized via **Pillow**.
3. Each rendered page receives objective **Readability Diagnostics** (resolution, aspect ratio, Laplacian blur/sharpness metric, contrast/brightness spread) so low-quality or illegible scans are surfaced before extraction.

### 3.3 Patram Inference (`services/patram_client.py`)
- Defines an abstract `PatramAdapter` protocol:
  - `health() -> AdapterHealth`
  - `infer(image: PageImage, prompt: str, *, json_mode: bool = False) -> PatramRawResponse`
- **Two concrete adapters:**
  1. `TransformersAdapter`: Loads `bharatgenai/Patram1.5-7B` via `AutoProcessor` + `AutoModelForCausalLM(..., trust_remote_code=True)`. Uses server-side `HF_TOKEN` if needed.
  2. `VLLMAdapter`: Calls an OpenAI-compatible vLLM server serving `bharatgenai/Patram1.5-7B` (`PATRAM_VLLM_BASE_URL` + optional `PATRAM_VLLM_API_KEY`).
- **Strict Integrity Rules:**
  - If `PATRAM_PROVIDER=none` or the endpoint/model is unreachable, the adapter returns an explicit `MODEL_UNAVAILABLE` / `NOT_CONFIGURED` status.
  - Never simulates a successful Patram call.
  - Never silently substitutes another VLM/LLM.
  - Preserves raw model response text (`raw_text`, `latency_ms`, `model_id`, `prompt_hash`) separately from verification output.

### 3.4 Extraction Schema (`services/extraction_service.py`)
- Prompts Patram 1.5 with a structured extraction schema per document profile (e.g., invoice, form, notice, generic key-value) plus a request for **verbatim evidence quotes** and **page numbers**.
- Produces `ExtractionResult`:
  - `raw_model_output`: Untouched Patram output + parse status.
  - `extracted_fields`: List of `CandidateField` (`field_name`, `value`, `claimed_page`, `claimed_quote`, `model_abstained`).

### 3.5 Evidence Representation (`services/evidence_service.py`)
- Every candidate field must be linked to an `EvidenceRecord`:
  - `page_number`: Verified page index (or `null` if unavailable).
  - `quote`: Verbatim text snippet observed on the page (or `null`).
  - `bounding_box`: Normalized `[x1, y1, x2, y2]` coordinates **only if actually produced/verified**; otherwise `null`.
  - `locator_status`: `"AVAILABLE"` | `"PARTIAL"` | `"UNAVAILABLE"`.
  - `grounding_method`: e.g. `"patram_ocr_cross_check"`, `"exact_match"`, `"fuzzy_match"`, `"none"`.
- **Rule:** Never invent page numbers, quotes, or bounding boxes. If unavailable, `locator_status = "UNAVAILABLE"` is recorded explicitly.

### 3.6 Independent Verification (`services/verification_service.py`)
Verification combines three independent signals:
1. **Evidence Grounding (`evidence_service.py`):** Verifies that the extracted value is actually present in an independent Patram 1.5 page-level OCR 3.0 read (or localized region read).
2. **Targeted Independent Recheck (`targeted_recheck.py`):** High-risk fields (`grand_total`, `subtotal`, `tax_amount`, `invoice_date`, `due_date`, `gstin`, `pan`, `account_number`, `ifsc`, `signature_present`, `stamp_present`) are re-queried using an independent, neutral prompt / cropped or page-focused pass. Disagreement between Pass 1 and Pass 2 is recorded as a conflict.
3. **Deterministic Rule Engine (`rule_engine.py`):** Runs pure-Python deterministic checks:
   - Arithmetic rules (`sum(line_items) == subtotal`, `subtotal + tax == grand_total` within rounding tolerance).
   - Date rules (valid calendar date, `due_date >= invoice_date`).
   - Format & checksum rules (e.g., GSTIN 15-char structure + checksum, IFSC, currency normalization).
   - Cross-field consistency (currency symbol consistency, duplicate/conflicting totals).

### 3.7 Decision Policy (`services/decision_engine.py`)
Combines model abstention, page readability, evidence grounding, targeted recheck agreement, and deterministic rule outcomes into one of four explicit field verdicts:
- `VERIFIED`
- `FLAGGED_CONFLICT`
- `UNVERIFIED`
- `ABSTAINED`

(See [docs/VERIFICATION_POLICY.md](docs/VERIFICATION_POLICY.md) for the exact decision matrix.)

### 3.8 Audit Report (`services/audit_service.py`)
Produces an `AuditReport` JSON + summary containing:
- Document metadata & page quality diagnostics.
- **Raw Patram 1.5 Output** (clearly labeled as unverified model output).
- **Field-by-Field Verification Table** (verdict, evidence locator status, recheck result, rule traces, abstention reason).
- **Document-Level Trust Summary** (`PASS`, `PASS_WITH_WARNINGS`, `ACTION_REQUIRED`, `ABSTAINED_DOCUMENT`).

### 3.9 Benchmark Flow (`evaluation/` & `services/benchmark_service.py`)
1. `evaluation/generators/` builds synthetic documents with known ground truth and controlled failure injections (`evaluation/mutations/`): arithmetic mismatches, blurred regions, missing fields, conflicting values, noisy scans.
2. `evaluation/runners/baseline_runner.py` runs **Patram 1.5 Alone** (raw extraction without verification).
3. `evaluation/runners/satyacheck_runner.py` runs **Patram 1.5 + SatyaCheck**.
4. `evaluation/metrics/` computes **Silent Error Rate**, **Abstention Precision/Recall**, **Conflict Catch Rate**, and **End-to-End Trust Accuracy**.
5. `evaluation/reports/` generates reproducible Markdown/JSON comparison reports.

---

## 4. Security & Privacy Boundaries
- `HF_TOKEN`, `PATRAM_VLLM_API_KEY`, and inference endpoints exist **only** in backend environment variables.
- Frontend communicates exclusively with FastAPI `/api/*` using `NEXT_PUBLIC_API_BASE_URL`.
- Model weights are never committed to Git and never downloaded during frontend builds.
- Raw model outputs are preserved for debugging with document-content redaction in structured application logs.
