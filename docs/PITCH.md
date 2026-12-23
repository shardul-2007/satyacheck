# SatyaCheck — Submission Write-Up (Track 3: Zero Silent Errors)

**Project:** SatyaCheck — The Trust Layer for Patram 1.5  
**Competition:** BharatGen Patram Innovision Hackathon 2026 · Track 3: Zero silent errors  
**Model:** `bharatgenai/Patram1.5-7B`

---

## 1. Problem
Document vision-language models such as BharatGen Patram 1.5 can parse invoices, forms, and mixed-script scans directly from page images. However, in financial, legal, and administrative workflows, **the most dangerous failure is a silent error**: a plausible-looking wrong digit, an arithmetic mismatch, or a guessed value for a blurred field that passes downstream without warning. Model confidence scores are not proof.

## 2. Solution
**SatyaCheck** is an evidence-grounded verification layer wrapped around `bharatgenai/Patram1.5-7B`. Rather than trusting a single model generation, SatyaCheck separates **model output** from **verification output** and evaluates every extracted field through four independent stages—**Evidence Validation**, **Targeted Consistency Recheck**, **Precondition-Guarded Deterministic Rules**, and **Selective Abstention**—emitting one of three explicit decisions: `VERIFIED`, `REVIEW_REQUIRED`, or `ABSTAIN`.

## 3. What Is Original
- **Strict Separation of Generation and Verification:** Raw Patram outputs are preserved separately from verification verdicts and never treated as self-proving.
- **No Fabricated Locators or Probabilities:** SatyaCheck never invents bounding boxes, page numbers, quotes, or uncalibrated confidence scores; when coordinates are unavailable, it states so explicitly and falls back to qualitative `evidence_status`.
- **Precondition-Guarded Rules:** Deterministic rules (e.g., `subtotal + tax - discount == total`) execute *only* when all required inputs are explicitly present—never assuming a tax rate or assuming a missing discount is zero.
- **Silent Error Challenge Benchmark:** A 50-document, 550-case synthetic mutation benchmark across 10 failure-mode categories specifically measuring **Silent Error Escape Rate** rather than overall accuracy alone.

## 4. Patram 1.5 Integration
SatyaCheck connects to `bharatgenai/Patram1.5-7B` via a pluggable `PatramAdapter` supporting both:
- **`TransformersProvider`:** `AutoProcessor` + `AutoModelForImageTextToText` (`trust_remote_code=True`, backend-only `HF_TOKEN`, worker-singleton loading, `model.eval()`, `torch.inference_mode()`).
- **`VLLMProvider`:** OpenAI-compatible multimodal `/chat/completions` endpoint with timeouts and transient retries.

If no real model is configured or reachable, the system explicitly reports `MODEL NOT CONFIGURED` or `MODEL ERROR` and refuses to simulate inference.

## 5. Verification Methodology
1. **Evidence Validation (`evidence_service.py`):** Verifies `source_page` existence, quote presence, quote-to-answer consistency, and justified normalization; flags model-reported quotes as `is_self_reported_only=True`.
2. **Targeted Recheck (`targeted_recheck.py`):** Re-queries high-risk fields (totals, taxes, dates, IDs, stamps/signatures) on the original page image using a neutral, non-anchored prompt. Explicitly labeled as a **same-model consistency check**, not independent ground truth.
3. **Deterministic Rule Engine (`rule_engine.py`):** Evaluates line-item sums, total equations, `quantity × unit_rate`, valid calendar dates & chronological order, English/Indian-scale amount-in-words, required fields, and explicit unit conversions.
4. **Decision Engine (`decision_engine.py`):** Assigns `ABSTAIN` (missing/unreadable/ambiguous evidence), `REVIEW_REQUIRED` (conflict, recheck disagreement, rule failure, unsupported transformation), or `VERIFIED` (all checks satisfied).

## 6. Evaluation Methodology
`evaluation/generate_dataset.py` produces **50 synthetic document packages** (5 per category × 10 categories) and **550 labelled field-level cases**, pairing clean ground-truth documents with controlled mutations (digit perturbation, missing fields, Gaussian-blurred regions, conflicting dates, table row swaps, arithmetic mismatches, wrong unit conversions, duplicate ambiguous labels, and cross-page conflicts). `evaluation/run_all.py` compares *Patram Alone* against *Patram + SatyaCheck* on identical inputs.

## 7. Results
- **Software & Pipeline Verification:** All `38` backend unit/integration/security tests (`pytest`), `12` frontend QA/accessibility tests (`vitest`), `ruff`, `mypy`, `eslint`, `tsc`, and `next build` pass.
- **Real Model Benchmark:** Real `bharatgenai/Patram1.5-7B` benchmark metrics are pending execution of `python -m evaluation.run_all --mode real` on GPU hardware (>= 24 GB VRAM) with `HF_TOKEN` configured. Fixture-mode validation (`FIXTURE_TEST_MODE_NOT_REAL_MODEL`) confirmed end-to-end pipeline execution across all 550 cases and is strictly separated from real model results.

## 8. Limitations
- Same-model targeted rechecks detect instability but cannot guarantee against correlated hallucinations not covered by deterministic rules.
- MVP document storage and rate limiting are in-memory and non-durable across server restarts.
- Running a 7B VLM in production requires a 24 GB+ VRAM CUDA GPU (`vllm` or HF Docker Space).

## 9. Impact
SatyaCheck turns silent extraction failures into explicit, auditable `REVIEW_REQUIRED` and `ABSTAIN` signals—enabling organizations using Patram 1.5 to automate `VERIFIED` fields safely while focusing human review strictly on uncertain or conflicting items.
