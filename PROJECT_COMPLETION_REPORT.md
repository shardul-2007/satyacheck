# SatyaCheck — Project Completion Report

**Project:** SatyaCheck — The Trust Layer for Patram 1.5  
**Competition:** BharatGen Patram Innovision Hackathon 2026 · Track 3: Zero Silent Errors  
**GitHub:** https://github.com/shardul-2007/satyacheck  
**Frontend (Vercel):** https://frontend-seven-ecru-61la4jq9i8.vercel.app  
**Hugging Face Space:** https://huggingface.co/spaces/shardul797/satya-check (not active on paid GPU)  
**Target Model:** `bharatgenai/Patram1.5-7B`

---

## 1. Completed Features
- **Monorepo & Documentation:** Complete architecture, data model, verification policy, evaluation plan, security, privacy, setup, demo script, pitch, and deployment guides.
- **Patram 1.5 Provider Abstraction (`backend/app/services/providers/`):**
  - `TransformersProvider`: `AutoProcessor` + `AutoModelForImageTextToText` (`trust_remote_code=True`, worker-singleton, `model.eval()`, `torch.inference_mode()`, backend-only `HF_TOKEN`).
  - `VLLMProvider`: OpenAI-compatible multimodal `/chat/completions` client with timeouts and transient retries.
  - `UnconfiguredProvider`: Explicit `MODEL NOT CONFIGURED` state without faking inference.
- **Document Ingestion & Safety (`backend/app/utils/file_safety.py`, `document_processor.py`, `document_store.py`):** Magic-byte + extension validation, size/page/pixel limits, password-protected & malformed PDF rejection, SHA-256 document/page hashes, readability diagnostics, temporary storage outside `public/`, and immediate raw-upload cleanup.
- **5-Module Verification Engine:**
  1. `evidence_service.py` (page existence, quote support, non-fabricated locators)
  2. `targeted_recheck.py` (high-risk same-model consistency check)
  3. `rule_engine.py` (precondition-guarded math, dates, amount-in-words, unit conversions)
  4. `decision_engine.py` (`VERIFIED`, `REVIEW_REQUIRED`, `ABSTAIN`)
  5. `audit_service.py` & `verification_service.py` (immutable audit trail)
- **FastAPI `/api/v1` + Health Endpoints:** `/health`, `/ready`, `/api/health`, `/api/status`, `/api/v1/system/status`, `/api/v1/documents/*`, `/api/v1/verifications/*`, `/api/v1/benchmark/*`, CORS, rate limiting, `X-Request-ID`, and bounded inference concurrency/queue.
- **Next.js App Router Frontend (`frontend/`):** 7 pages (`/`, `/workspace`, `/results/[auditId]`, `/viewer`, `/benchmarks`, `/methodology`, `/status`) and 10+ accessible components.
- **Separate CPU & GPU Deployment Configs:**
  - GPU Space: `backend/Dockerfile` + `backend/requirements.txt` (`torch==2.10.0`, `transformers==4.57.6`).
  - Free CPU API: `backend/Dockerfile.cpu` + `backend/requirements-cpu.txt` + `render.yaml` (`PATRAM_PROVIDER=none`, explicitly reporting Patram unavailable).
- **Silent Error Challenge Benchmark (`evaluation/`):** 50 synthetic documents, 550 labelled cases across 10 categories, baseline vs. SatyaCheck runners, and JSON/CSV/Markdown report generation.

---

## 2. Remaining Features / Open Work
1. **Live Real-Model Execution:** Running `bharatgenai/Patram1.5-7B` on a 24 GB+ VRAM GPU host and executing `python -m evaluation.run_all --mode real`.
2. **Vercel → Live Backend Connection:** Setting `NEXT_PUBLIC_API_BASE_URL` in Vercel once a public backend (either free CPU Render API or GPU host) is live, and disabling `vercel_authentication` Deployment Protection if public judges need access.
3. **Screenshots & 3-Minute Demo Video:** Recording against the live GPU-backed application.

---

## 3. Bugs Discovered and Fixed
1. **Misleading `MODEL LOADING` State on Lazy Load:** `TransformersProvider.health()` previously reported `availability_state="MODEL LOADING"` and `status="LOADING"` when `PATRAM_LOAD_ON_STARTUP=false` and loading had not started. Fixed in `backend/app/schemas/health.py` and `backend/app/services/providers/transformers_provider.py` to distinguish `NOT_LOADED` (`MODEL NOT LOADED`), `LOADING` (`MODEL LOADING`), `READY` (`REAL MODEL AVAILABLE`), and `FAILED` (`MODEL ERROR`).
2. **Container Crash-Loop Risk on Startup OOM:** `backend/app/main.py` now catches `PatramStartupError` during `lifespan` warmup so `/health` stays `200` and `/ready` returns `503` cleanly.
3. **Windows PyMuPDF Handle Lock on Malformed PDFs:** Wrapped raw upload cleanup in `document_store.py` so Windows file-handle locks during malformed PDF exceptions do not mask HTTP `422` responses.

---

## 4. Deployment & Free Hosting Evaluation ($0 Budget)

| Platform | Free RAM / CPU | Docker | Catch | Can Run `Patram1.5-7B`? |
| :--- | :--- | :---: | :--- | :---: |
| **Render (Free)** | 512 MB / <1 vCPU | Yes | Sleeps after 15m idle (30–60s cold start); 750 hrs/mo; **no card required** | **No** (API + verification only via `Dockerfile.cpu`) |
| **Koyeb (Free)** | 512 MB / 0.1 vCPU | Yes | Sleeps after 1h; **card required** at signup | **No** |
| **Fly.io** | 256 MB / Shared | Yes | $5/mo credit requires **card** | **No** |
| **HF Spaces (CPU Basic)** | 16 GB / 2 vCPU | Yes | Downgrading/creating Docker Spaces requires **PRO ($9/mo)** | **No** (no GPU) |

- **Current Live Status:**
  - **GitHub:** https://github.com/shardul-2007/satyacheck (local branch has unpushed `Dockerfile.cpu` / health-fix edits awaiting your approval).
  - **Vercel Frontend:** https://frontend-seven-ecru-61la4jq9i8.vercel.app (`READY`, currently defaults to `http://localhost:8000` and has `vercel_authentication` enabled).
  - **HF Space (`shardul797/satyacheck`):** Paused/not running to avoid paid GPU/PRO charges.

---

## 5. Actual Model Inference & Benchmark Status
- **Real `bharatgenai/Patram1.5-7B` Inference:** **Not yet executed** (no local GPU or `HF_TOKEN` configured).
- **Fixture-Mode Benchmark (`FIXTURE_TEST_MODE_NOT_REAL_MODEL`):**
  - Command: `.\backend\.venv\Scripts\python -m evaluation.run_all --mode fixture`
  - Result: `Documents: 50 | Cases: 550`, `Baseline Silent Error Escape Rate: 1.0`, `SatyaCheck Silent Error Escape Rate: 0.0`.
  - **Note:** Fixture results validate pipeline logic only and are **not** real Patram 1.5 performance.

---

## 6. Validation Suite Results (Observed After Final Edits)

| Check | Command | Result |
| :--- | :--- | :--- |
| **Backend Lint** | `.\.venv\Scripts\ruff check app tests ../evaluation ../scripts/patram_smoke_test.py` | `All checks passed!` |
| **Backend Typecheck** | `.\.venv\Scripts\mypy app` | `Success: no issues found in 39 source files` |
| **Backend Pytest** | `.\.venv\Scripts\pytest -v` | `40 passed, 1 warning in 25.34s` |
| **Frontend Lint** | `npm run lint` | `No ESLint warnings or errors` |
| **Frontend Typecheck** | `npm run typecheck` | Passed (`0` errors) |
| **Frontend Tests** | `npm test` | `2 passed (2) \| 12 passed (12)` |
| **Frontend Build** | `npm run build` | `Compiled successfully` (10/10 routes) |

---

## 7. Known Limitations
1. **Docker CPU image not locally built:** `backend/Dockerfile.cpu` has been statically reviewed but not built locally via `docker build` (no local Docker daemon installed).
2. **Actual Patram 1.5 inference not tested:** Real `bharatgenai/Patram1.5-7B` loading and inference have not been executed yet (no local GPU / `HF_TOKEN`).
3. **Free cloud deployment not yet verified:** Optional Render free-tier deployment (`render.yaml`) has not been deployed or live-tested yet (note: Render free tier has 512 MB RAM and sleeps after 15m idle, and cannot run a 7B VLM locally).
4. **Same-model consistency recheck:** Targeted rechecks use the same Patram 1.5 model (`consistency_check_same_model`) and are not statistically independent ground truth.
5. **Ephemeral MVP state:** Document storage and rate limiting are in-memory and non-durable across server restarts.

---

## 8. Exact Remaining Manual Steps
1. **Approve & Push Local Changes:** Review `git diff` below and push `main` to GitHub (`git -c http.sslBackend=openssl push origin main`).
2. **Optional Free CPU Backend (Render):** Import the repo in Render using `render.yaml` (`backend/Dockerfile.cpu`, no credit card required) to host the API + UI connection at $0 (note: Patram inference will report `MODEL NOT CONFIGURED` without a GPU endpoint).
3. **Real Patram 1.5 Inference (When GPU Available):** Deploy `backend/Dockerfile` on a 24 GB+ VRAM GPU host (or connect `PATRAM_PROVIDER=vllm` to an external vLLM server), set `NEXT_PUBLIC_API_BASE_URL` in Vercel, disable Vercel Deployment Protection for public judging, run `python -m evaluation.run_all --mode real`, and record the <= 3-minute demo video.
