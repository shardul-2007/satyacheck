# SatyaCheck — 3-Minute Product Demo Script

**Competition:** BharatGen Patram Innovision Hackathon 2026  
**Track:** Track 3 — Zero silent errors  
**Target Duration:** 2:45–3:00 (strictly under 3 minutes)  
**Integrity Rule:** Record **only** against a running backend with real `bharatgenai/Patram1.5-7B` inference (`REAL MODEL AVAILABLE`). Do not use fake outputs or claim unmeasured metrics.

---

## Beat-by-Beat Timeline

| Time | Beat | Screen / Action | Narration Key Points |
| :--- | :--- | :--- | :--- |
| **0:00–0:25** | **1. The Problem** | Home (`/`) + System Status (`/status`) | Document VLMs can read scans without OCR, but a single wrong digit or guessed field becomes a **silent error** if accepted unverified. Show `/status` confirming `REAL MODEL AVAILABLE` (`bharatgenai/Patram1.5-7B`). |
| **0:25–0:45** | **2. Original Synthetic Document** | Workspace (`/workspace`) | Upload a **clean synthetic invoice** (`INV-SYN-2026-001`, known ground truth: Subtotal `1000`, Tax `180`, Discount `0`, Grand Total `1180.00`). Show rendered page preview and SHA-256 hash. |
| **0:45–1:10** | **3. Real Patram 1.5 Extraction** | Workspace → Audit Report | Run `Start Verification`. Show Patram 1.5's original extraction alongside SatyaCheck's `VERIFIED` badges, evidence quotes, agreeing targeted rechecks, and passing deterministic math rules. |
| **1:10–1:35** | **4. Planted Error (Controlled Mutation)** | Workspace (`/workspace`) | Upload a **mutated synthetic copy** containing: (a) a printed `grand_total` mismatch (`1255.00` vs. `1000 + 180 - 0`), and (b) a Gaussian-blurred `tax_amount` region. |
| **1:35–2:15** | **5 & 6. SatyaCheck Verification & Decisions** | Results (`/results/[id]`) + Document Viewer (`/viewer`) | Walk through the 4 signals: **(1) Evidence check** (page & quote), **(2) Targeted visual recheck** (same-model consistency check), **(3) Deterministic rules** (`R002_TOTAL_EQUATION` FAIL), and **(4) Decision explanation**: `grand_total` → **`REVIEW_REQUIRED`**, blurred field → **`ABSTAIN`**, clean fields → **`VERIFIED`**. Click `Inspect Page 1` in Document Viewer (noting no fabricated bounding boxes). |
| **2:15–2:40** | **7. Benchmark Evidence** | Benchmarks (`/benchmarks`) | Show **actual measured** *Patram Alone* vs. *Patram + SatyaCheck* comparison from `python -m evaluation.run_all --mode real` (Silent Error Escape Rate, False Acceptance Rate, Correct Abstention Rate, Coverage). |
| **2:40–3:00** | **8. Impact** | Home / Summary | SatyaCheck does not claim zero errors—it turns silent failures into explicit `REVIEW_REQUIRED` and `ABSTAIN` signals, focusing human review only where evidence is missing or conflicting. |
