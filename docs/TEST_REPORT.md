# SatyaCheck Quality Assurance Test Report

**Date:** 2026-12-24  
**Branch:** `main`  
**Scope:** Full frontend, backend, evaluation, and security QA pass (all checks executed after final edits).

---

## Summary Table

| Test Name | Command | Status | Result | Remaining Issue |
| :--- | :--- | :---: | :--- | :--- |
| **Frontend Lint** | `cd frontend && npm run lint` | **PASS** | `No ESLint warnings or errors` | `next lint` deprecation notice for Next.js 16 |
| **Frontend Typecheck** | `cd frontend && npm run typecheck` | **PASS** | `tsc --noEmit` exited 0 (0 errors) | None |
| **Frontend QA & A11y Suite** | `cd frontend && npm test` | **PASS** | `2 passed (2) \| 12 passed (12)` (`a11y_responsive.test.tsx`, `qa_suite.test.tsx`) | API calls mocked in Vitest jsdom |
| **Frontend Production Build** | `cd frontend && npm run build` | **PASS** | `Compiled successfully`, 10/10 routes built | Live Vercel deployment not yet executed |
| **Backend Lint** | `cd backend && .\.venv\Scripts\ruff check app tests ../evaluation ../scripts/patram_smoke_test.py` | **PASS** | `All checks passed!` | None |
| **Backend Typecheck** | `cd backend && .\.venv\Scripts\mypy app` | **PASS** | `Success: no issues found in 39 source files` | None |
| **Backend & Evaluation Pytest** | `cd backend && .\.venv\Scripts\pytest -v` | **PASS** | `38 passed, 1 warning in 41.07s` | 1 Starlette `httpx` deprecation warning; real Patram GPU inference not run locally (`HF_TOKEN` not set) |
| **Secret & Private File Scan** | PowerShell `Select-String` + `git ls-files` | **PASS** | `NO_SECRETS_FOUND`, `NO_FORBIDDEN_FILES` | None |

---

## Coverage Breakdown

- **Frontend (`12/12` Vitest tests):** Homepage rendering, valid file upload & progress, invalid file rejection, backend unreachable state, model unavailable (`MODEL NOT CONFIGURED`) state, processing timeline states, visually distinct `VERIFIED`/`REVIEW_REQUIRED`/`ABSTAIN` badges, audit report & evidence page navigation, benchmark dashboard rendering, non-fabricated bounding-box highlights, keyboard navigation, and responsive mobile menu toggle.
- **Backend (`38/38` Pytest tests):** `/health` liveness, `/ready` readiness (`503` when unconfigured), `/api/v1/system/status`, document validation (MIME/magic bytes, size, extensions, corrupt images, password-protected & malformed PDFs, page limits), PDF rendering & temp cleanup, Patram provider abstraction & retries, extraction schema validation, evidence validation, targeted recheck, deterministic rule preconditions, decision engine (`VERIFIED`, `REVIEW_REQUIRED`, `ABSTAIN`), audit reports, rate limiting (`429`), UUID validation, prompt-injection/malformed JSON handling, and secret non-leakage.
- **Evaluation (`5/5` Pytest tests):** 50-document / 550-case generation, reproducible document hashes & ground truth loading, refusal to run `--mode real` when Patram is unavailable, 1:1 baseline vs. SatyaCheck case parity, and documented metric denominators.

---

## Remaining Open Items (Require User Credentials / Live Hosting)
1. **Real `bharatgenai/Patram1.5-7B` Inference & Benchmark:** Requires GPU hardware (>= 24 GB VRAM) and `HF_TOKEN` with access accepted on `bharatgenai/Patram1.5-7B`.
2. **Hugging Face Docker Space & Vercel Live Verification:** Deployment artifacts are verified locally; live `/health`, `/ready`, and end-to-end browser verification await deployment to HF Spaces and Vercel.
