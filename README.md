# SatyaCheck — The Trust Layer for Patram 1.5

> **Trust every answer. Verify every claim. Abstain when uncertain.**

An evidence-grounded verification layer for **BharatGen Patram 1.5** (`bharatgenai/Patram1.5-7B`) that detects silent document extraction errors through evidence checks, targeted rechecks, deterministic validation, and selective abstention. Built for **BharatGen Patram Innovision Hackathon 2026 — Track 3 (Zero Silent Errors)**.

---

## 1. Project Overview & Track 3 Alignment
- **Competition:** BharatGen Patram Innovision Hackathon 2026
- **Selected Theme:** Track 3 — *Zero silent errors*
- **Core Question:** *How can Patram's answers be made accurate enough to trust without a person checking every answer?*

SatyaCheck is **not** a generic PDF chatbot, OCR wrapper, or RAG app. It is a multi-signal verification pipeline wrapped around `bharatgenai/Patram1.5-7B` that keeps raw model outputs strictly separated from verification verdicts.

---

## 2. Problem Statement
Vision-language models can parse complex scans, forms, and mixed-script documents directly from page images, yet a single misread digit, guessed missing field, or arithmetic mismatch can pass silently into downstream financial or administrative systems. Model confidence scores are not proof.

---

## 3. Solution Architecture
```text
Document (PDF/PNG/JPG) -> Validation & Page Rendering (PyMuPDF + Pillow, outside public/)
  -> Patram 1.5 Extraction (Transformers or OpenAI-compatible vLLM)
  -> Verification Engine:
       1. Evidence Validation (page existence, quote support, no fabricated boxes)
       2. Targeted Recheck (high-risk same-model consistency check)
       3. Deterministic Rule Engine (precondition-guarded math, dates, units, words)
       4. Decision Engine (VERIFIED | REVIEW_REQUIRED | ABSTAIN)
  -> Evidence-Backed Audit Report & Silent Error Benchmark
```
See [ARCHITECTURE.md](ARCHITECTURE.md) and [docs/DATA_MODEL.md](docs/DATA_MODEL.md).

---

## 4. How Patram 1.5 Is Used
SatyaCheck integrates with **`bharatgenai/Patram1.5-7B`** via a pluggable `PatramAdapter` ([docs/PATRAM_INTEGRATION.md](docs/PATRAM_INTEGRATION.md)):
- **`TransformersProvider`:** Loads `AutoProcessor` and `AutoModelForImageTextToText` with `trust_remote_code=True` and backend-only `HF_TOKEN` once per worker (`model.eval()` + `torch.inference_mode()`).
- **`VLLMProvider`:** Calls an OpenAI-compatible vLLM endpoint with base64 page PNGs, timeouts, and transient retries.
- **`UnconfiguredProvider`:** Explicitly reports `MODEL NOT CONFIGURED` and never fakes inference.

---

## 5. Verification Methodology
Every extracted field is assigned one of three explicit outcomes ([docs/VERIFICATION_POLICY.md](docs/VERIFICATION_POLICY.md)):
- **`VERIFIED`:** Source page & verbatim quote support the answer, high-risk consistency rechecks agree, and all applicable deterministic rules pass.
- **`REVIEW_REQUIRED`:** Recheck disagreement, deterministic rule failure, conflicting evidence, or unsupported normalization detected.
- **`ABSTAIN`:** Evidence is missing, blurred/unreadable, or ambiguous.

---

## 6. Benchmark Methodology & Reproducibility
The **SatyaCheck Silent Error Challenge** ([docs/EVALUATION_PLAN.md](docs/EVALUATION_PLAN.md)) evaluates **50 synthetic document packages** (5 per category across 10 failure-mode categories) and **550 labelled field-level cases** comparing *Patram Alone* vs. *Patram + SatyaCheck*.

```bash
# Run in real Patram 1.5 mode (requires configured HF Space / vLLM / GPU)
python -m evaluation.run_all --mode real

# Run in clearly labelled fixture test mode (pipeline validation only; NOT real model results)
python -m evaluation.run_all --mode fixture
```

---

## 7. Evaluation Results
- **Real `bharatgenai/Patram1.5-7B` Benchmark:** *Pending execution on GPU hardware with `HF_TOKEN` accepted on `bharatgenai/Patram1.5-7B`.* Real model scores will be published here only after running `python -m evaluation.run_all --mode real`.
- **Pipeline Fixture Validation (`FIXTURE_TEST_MODE_NOT_REAL_MODEL`):** Verified end-to-end across 50 synthetic documents / 550 cases (`python -m evaluation.run_all --mode fixture`), confirming the verification pipeline reduces silent error escape rate to `0.0` on the fixture suite. *(Fixture results are not real model benchmarks.)*

---

## 8. Setup Instructions & Environment Variables
- Full local setup: [docs/SETUP.md](docs/SETUP.md)
- Patram 1.5 hardware & smoke test: [docs/PATRAM_SETUP.md](docs/PATRAM_SETUP.md)
- Environment template: [.env.example](.env.example)

Key variables:
- `NEXT_PUBLIC_API_BASE_URL` (Frontend public backend URL)
- `HF_TOKEN` (Backend-only Hugging Face secret; never expose to frontend)
- `PATRAM_MODEL=bharatgenai/Patram1.5-7B`
- `PATRAM_PROVIDER` (`none`, `transformers`, or `vllm`)
- `ALLOWED_ORIGINS`, `MAX_UPLOAD_MB`, `MAX_PDF_PAGES`

---

## 9. Deployment Instructions
- Overview: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- Backend on Hugging Face Docker Spaces (port `7860`, GPU): [docs/HF_SPACES_DEPLOYMENT.md](docs/HF_SPACES_DEPLOYMENT.md)
- Frontend on Vercel (Next.js App Router): [docs/VERCEL_DEPLOYMENT.md](docs/VERCEL_DEPLOYMENT.md)

---

## 10. Known Limitations
1. Targeted rechecks use the same `bharatgenai/Patram1.5-7B` model; they measure consistency rather than statistically independent ground truth.
2. MVP temporary document storage and rate limiting are in-memory and not durable across server restarts.
3. Local `transformers` inference of a 7B VLM requires a CUDA GPU (>= 24 GB VRAM recommended); CPU execution is not suitable for interactive latency.

---

## 11. Screenshots & Demo
- **Screenshots:** *To be added after capturing from the running production deployment.*
- **Demo Script:** [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) *(Demo video link will be added once recorded.)*

---

## 12. Attribution, Security & License
- **Model Attribution:** Built for [BharatGen Patram 1.5 (`bharatgenai/Patram1.5-7B`)](https://huggingface.co/bharatgenai/Patram1.5-7B).
- **Security & Privacy:** [docs/SECURITY.md](docs/SECURITY.md) · [docs/PRIVACY.md](docs/PRIVACY.md)
- **Citation:** [CITATION.cff](CITATION.cff)
- **License:** [Apache-2.0](LICENSE)
