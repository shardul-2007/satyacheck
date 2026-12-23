# SatyaCheck Data Model Specification

All backend contracts are defined with **Pydantic v2** in `backend/app/schemas/` and mirrored in TypeScript types in `frontend/src/types/`.

A core invariant of SatyaCheck is that **Patram Model Output** and **Verification Output** are never merged into a single ambiguous object.

---

## 1. Document & Page Schemas

```text
DocumentInput
  ├── document_id: str (UUID)
  ├── filename: str
  ├── mime_type: str
  ├── page_count: int
  └── pages: list[PageArtifact]

PageArtifact
  ├── page_number: int (1-indexed)
  ├── image_path: str (server-local temp path, never exposed raw)
  ├── width_px: int
  ├── height_px: int
  ├── dpi: int
  └── quality: PageQualityMetrics
        ├── blur_score: float (Laplacian variance)
        ├── contrast_score: float
        ├── is_low_resolution: bool
        └── readability_status: "READABLE" | "DEGRADED" | "UNREADABLE"
```

---

## 2. Patram 1.5 Inference Schemas (Model Output Layer)

```text
PatramRawResponse
  ├── request_id: str
  ├── model_id: str ("bharatgenai/Patram1.5-7B")
  ├── provider: "vllm" | "transformers" | "none"
  ├── status: "OK" | "MODEL_UNAVAILABLE" | "NOT_CONFIGURED" | "TIMEOUT" | "ERROR"
  ├── raw_text: str | null
  ├── latency_ms: float | null
  └── error_detail: str | null

CandidateField
  ├── field_name: str
  ├── raw_value: str | null
  ├── normalized_value: str | float | null
  ├── risk_level: "LOW" | "MEDIUM" | "HIGH"
  ├── claimed_page: int | null
  ├── claimed_quote: str | null
  ├── model_abstained: bool
  └── abstention_text: str | null

ExtractionResult
  ├── document_id: str
  ├── raw_responses: list[PatramRawResponse]
  └── candidate_fields: list[CandidateField]
```

---

## 3. Evidence & Verification Schemas (Verification Layer)

```text
EvidenceLocatorStatus = "AVAILABLE" | "PARTIAL" | "UNAVAILABLE"

EvidenceRecord
  ├── field_name: str
  ├── locator_status: EvidenceLocatorStatus
  ├── page_number: int | null          # null if unavailable; never invented
  ├── verbatim_quote: str | null       # null if unavailable; never invented
  ├── bounding_box: list[float] | null # [x1, y1, x2, y2] normalized 0..1, or null
  ├── grounding_method: "patram_ocr_cross_check" | "exact_match" | "fuzzy_match" | "unavailable"
  └── match_score: float | null

RecheckResult
  ├── field_name: str
  ├── executed: bool
  ├── recheck_value: str | null
  ├── agrees_with_primary: bool | null
  ├── raw_response: PatramRawResponse | null
  └── notes: str | null

RuleCheckResult
  ├── rule_id: str
  ├── rule_name: str
  ├── field_names: list[str]
  ├── passed: bool | null              # null if inputs missing/not applicable
  ├── status: "PASS" | "FAIL" | "SKIPPED_MISSING_INPUT"
  └── message: str
```

---

## 4. Decision & Audit Report Schemas

```text
FieldVerdict = "VERIFIED" | "FLAGGED_CONFLICT" | "UNVERIFIED" | "ABSTAINED"

VerifiedField
  ├── field_name: str
  ├── verdict: FieldVerdict
  ├── final_value: str | float | null  # null when ABSTAINED
  ├── candidate_value: str | float | null
  ├── evidence: EvidenceRecord
  ├── recheck: RecheckResult | null
  ├── rules: list[RuleCheckResult]
  └── reasons: list[str]

DocumentTrustStatus = "PASS" | "PASS_WITH_WARNINGS" | "ACTION_REQUIRED" | "ABSTAINED_DOCUMENT"

AuditReport
  ├── audit_id: str
  ├── document_id: str
  ├── created_at: datetime (UTC)
  ├── model_id: str
  ├── trust_status: DocumentTrustStatus
  ├── summary_counts:
  │     ├── verified: int
  │     ├── flagged_conflict: int
  │     ├── unverified: int
  │     └── abstained: int
  ├── patram_output: ExtractionResult   # Strictly separated raw model output
  └── verification_fields: list[VerifiedField]
```
