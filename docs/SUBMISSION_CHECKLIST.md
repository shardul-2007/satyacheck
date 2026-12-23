# SatyaCheck Hackathon Submission Checklist (Track 3: Zero Silent Errors)

## Verified Locally (Ready)
- [x] **Track 3 Alignment:** Verification layer around `bharatgenai/Patram1.5-7B` with `VERIFIED`, `REVIEW_REQUIRED`, `ABSTAIN`.
- [x] **No Fake Inference / No Fabricated Evidence:** `PatramAdapter` reports `MODEL NOT CONFIGURED` when unconfigured; bounding boxes & quotes are never invented.
- [x] **Complete Backend & Frontend:** FastAPI `/api/v1/*` + `/health` + `/ready`, Next.js App Router 7-page dashboard.
- [x] **Tests & Static Checks:** 38/38 `pytest`, 12/12 `vitest`, `ruff`, `mypy`, `eslint`, `tsc`, `next build` all passing.
- [x] **Security & Secret Scan:** Zero secrets (`HF_TOKEN`), model weights, or private documents in Git.
- [x] **Deployment Configs:** `backend/Dockerfile` (port `7860`, GPU-ready) and Vercel Next.js config + guides.
- [x] **Documentation:** `README.md`, `ARCHITECTURE.md`, `CITATION.cff`, `docs/PITCH.md`, `docs/DEMO_SCRIPT.md`, `docs/TEST_REPORT.md`, `docs/SECURITY.md`, `docs/PRIVACY.md`.

## Pending User Actions (Before Submitting)
- [ ] **Push Public GitHub Repository:** Approve `main` contents, create `satyacheck` repo on GitHub, and `git push -u origin main`.
- [ ] **Deploy Backend to Hugging Face Docker Space:** Select 24 GB+ GPU hardware, add `HF_TOKEN` secret, set `PATRAM_MODEL=bharatgenai/Patram1.5-7B` and `PATRAM_PROVIDER=transformers`, verify `/health` and `/ready`.
- [ ] **Deploy Frontend to Vercel:** Connect `frontend/` root directory, set `NEXT_PUBLIC_API_BASE_URL` to the HF Space URL, verify live site.
- [ ] **Run Real Benchmark:** Execute `python -m evaluation.run_all --mode real` against the live Patram 1.5 endpoint and update `docs/RESULTS_SUMMARY.md` + `README.md`.
- [ ] **Capture Screenshots & Record <= 3-Min Demo Video:** Follow `docs/DEMO_SCRIPT.md` on the live running application and add links to `README.md`.
