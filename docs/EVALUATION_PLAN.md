# SatyaCheck Evaluation Plan

**Objective:** Measure whether SatyaCheck's verification layer measurably reduces **silent errors** compared with running `bharatgenai/Patram1.5-7B` alone.

---

## 1. Data Ethics & Synthetic-Only Rule
- **Zero real sensitive documents:** Never use real personal, financial, identity, or medical documents.
- All benchmark documents in `dataset/` are **100% synthetic** (generated programmatically via `evaluation/generators/`) or **explicitly permitted public sample templates** with synthetic entities.

---

## 2. Benchmark Suite Design (`evaluation/`)

### Document Categories
1. **Synthetic Invoices & Bills:** Line items, quantities, unit prices, GST/tax splits, subtotals, grand totals, dates, synthetic GSTINs.
2. **Synthetic Government / Administrative Forms:** Key-value fields, checkboxes, mixed English + Indic/Devanagari headers, stamp/signature blocks.
3. **Synthetic Notices & Receipts:** Dense tables, reference numbers, due dates.

### Controlled Failure Mutations (`evaluation/mutations/`)
To test Track 3 ("Zero Silent Errors") rigorously, the generator produces paired **Clean** and **Mutated** documents:
- `M1_ARITHMETIC_MISMATCH`: Line items or tax do not sum to printed grand total.
- `M2_BLURRED_REGION`: Gaussian blur / low-DPI degradation applied to a specific high-risk field (e.g., total or date) to test abstention.
- `M3_MISSING_FIELD`: Required field left blank or redacted.
- `M4_CONFLICTING_VALUES`: Two different totals or dates printed in header vs. footer.
- `M5_INVALID_IDENTIFIER`: Malformed synthetic GSTIN / date (`31/02/2026`).

---

## 3. Experimental Comparison

| Runner | Description |
| :--- | :--- |
| **`baseline_runner.py`** | Runs `bharatgenai/Patram1.5-7B` alone (single extraction pass, accepts output as-is). |
| **`satyacheck_runner.py`** | Runs `bharatgenai/Patram1.5-7B` + full SatyaCheck pipeline (evidence grounding, targeted recheck, deterministic rules, abstention). |

---

## 4. Core Metrics (`evaluation/metrics/`)

1. **Silent Error Rate (SER)** *(Primary Track 3 Metric — lower is better)*:
   $$\text{SER} = \frac{\text{Incorrect fields emitted as accepted/verified}}{\text{Total evaluated fields}}$$
2. **Error Catch Rate (ECR):**
   Fraction of actual extraction errors or document anomalies caught via `FLAGGED_CONFLICT` or `ABSTAINED`.
3. **Abstention Precision & Recall:**
   On `M2_BLURRED_REGION` and `M3_MISSING_FIELD`, how accurately the system abstains vs. hallucinating a value.
4. **False Flag Rate (FFR):**
   Fraction of truly correct fields wrongly flagged or abstained (measures usability / over-conservatism).
5. **End-to-End Trust Accuracy:**
   Correctness among fields marked `VERIFIED`.

All benchmark reports are generated with exact run metadata (model ID, provider, timestamp, dataset version) and never fabricate results.
