# SatyaCheck Verification & Abstention Policy

**Core Principle:** A model confidence score is **never** proof, and a field is **never** marked `VERIFIED` solely because Patram 1.5 generated it.

---

## 1. Field Verdict Definitions

| Verdict | Meaning | Downstream Handling |
| :--- | :--- | :--- |
| **`VERIFIED`** | Grounded in document evidence, passes all applicable deterministic rules, and (if high-risk) confirmed by independent recheck. | Safe for automated downstream consumption. |
| **`FLAGGED_CONFLICT`** | Contradiction detected: primary vs. recheck mismatch, arithmetic/rule failure, or conflicting values on the page. | Blocked from auto-acceptance; requires human review with conflict trace. |
| **`UNVERIFIED`** | No conflict found, but independent evidence locator is `UNAVAILABLE` or deterministic/recheck confirmation could not complete. | Held for review; never promoted to `VERIFIED`. |
| **`ABSTAINED`** | Evidence is missing, blank, unreadable/blurred, or Patram itself abstained. `final_value` is set to `null`. | System explicitly refuses to emit an ungrounded value. |

---

## 2. Decision Matrix (Ordered Precedence)

The `decision_engine.py` evaluates signals in strict precedence order:

1. **Model or Document Unreadable / Missing Evidence -> `ABSTAINED`**
   - Page `readability_status == "UNREADABLE"` for the target region/page, OR
   - `candidate.model_abstained == True`, OR
   - `candidate.raw_value` is empty/null and independent OCR recheck also finds no value.

2. **Deterministic Rule Failure -> `FLAGGED_CONFLICT`**
   - Any applicable rule in `rule_engine.py` returns `status == "FAIL"` (e.g., `subtotal + tax != grand_total`, invalid checksum, `due_date < invoice_date`).

3. **Targeted Recheck Disagreement -> `FLAGGED_CONFLICT`**
   - For high-risk fields, `recheck.executed == True` and `recheck.agrees_with_primary == False` after normalization.

4. **Missing Evidence Locator -> `UNVERIFIED`**
   - `evidence.locator_status == "UNAVAILABLE"` (e.g., value could not be grounded against independent page read).

5. **High-Risk Field Without Recheck -> `UNVERIFIED`**
   - `candidate.risk_level == "HIGH"` and `recheck.executed == False` (e.g., recheck timed out or failed).

6. **All Checks Satisfied -> `VERIFIED`**
   - `evidence.locator_status in ("AVAILABLE", "PARTIAL")` with valid grounding,
   - All applicable deterministic rules `PASS`,
   - If `risk_level == "HIGH"`, `recheck.agrees_with_primary == True`.

---

## 3. High-Risk Field Registry
By default, the following field categories trigger `targeted_recheck.py`:
- Monetary amounts: `subtotal`, `tax_amount`, `cgst`, `sgst`, `igst`, `grand_total`, `balance_due`
- Dates: `invoice_date`, `due_date`, `issue_date`, `expiry_date`
- Identifiers: `invoice_number`, `gstin`, `pan`, `ifsc`, `account_number`, `registration_number`
- Attestations: `signature_present`, `stamp_present`

---

## 4. Handling Model Unavailability
If `bharatgenai/Patram1.5-7B` is not configured or unreachable:
- SatyaCheck returns an explicit `MODEL_UNAVAILABLE` / `NOT_CONFIGURED` error state.
- It **never** fabricates `VERIFIED`, `ABSTAINED`, or synthetic model outputs.
