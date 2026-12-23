# SatyaCheck Demo Script (BharatGen Patram Innovision 2026 — Track 3)

1. **Problem Introduction (0:00–0:30):**
   - Show why Track 3 ("Zero Silent Errors") matters: a single wrong digit or guessed field in an invoice/form silently corrupts downstream workflows.
2. **System Readiness (`/status`, 0:30–0:50):**
   - Show live backend connectivity and explicit `REAL MODEL AVAILABLE` (or `MODEL NOT CONFIGURED` honesty) without exposing secrets.
3. **Document Ingestion & Verification (`/workspace`, 0:50–1:50):**
   - Upload a synthetic invoice with an arithmetic mismatch and a blurred field.
   - Show rendered page previews, SHA-256 hashes, and run `Patram 1.5 + SatyaCheck`.
4. **Audit Report & Evidence Inspection (`/results/[id]` & `/viewer`, 1:50–2:40):**
   - Walk through `VERIFIED`, `REVIEW_REQUIRED` (math rule failure / recheck disagreement), and `ABSTAIN` (blurred/missing field), plus the non-fabricated evidence panel.
5. **Benchmark Comparison (`/benchmarks`, 2:40–3:15):**
   - Compare *Patram Alone* vs. *SatyaCheck* Silent Error Escape Rate across the 10 failure-mode categories.
