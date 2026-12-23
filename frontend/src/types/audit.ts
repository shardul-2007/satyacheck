export type DecisionOutcome = "VERIFIED" | "REVIEW_REQUIRED" | "ABSTAIN";
export type QualitativeEvidenceStatus =
  | "SUFFICIENT"
  | "CONFLICTING"
  | "INSUFFICIENT"
  | "UNAVAILABLE";
export type ModelAvailabilityState =
  | "REAL MODEL AVAILABLE"
  | "MODEL NOT CONFIGURED"
  | "MODEL NOT LOADED"
  | "MODEL LOADING"
  | "MODEL ERROR";

export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  version: string;
  environment: string;
  patram: {
    provider: "none" | "vllm" | "transformers";
    model_id: string;
    configured: boolean;
    reachable: boolean;
    availability_state: ModelAvailabilityState;
    status: string;
    detail: string;
  };
}

export interface EvidenceAssessment {
  field_name: string;
  source_page: number | null;
  page_exists: boolean;
  evidence_quote: string | null;
  quote_present: boolean;
  answer_supported_by_quote: boolean;
  evidence_missing: boolean;
  conflicting_evidence: boolean;
  unsupported_transformation: boolean;
  original_value: string | number | boolean | null;
  normalized_value: string | number | boolean | null;
  locator_status: "AVAILABLE" | "PARTIAL" | "UNAVAILABLE";
  is_self_reported_only: boolean;
  notes: string[];
}

export interface RecheckAssessment {
  field_name: string;
  is_high_risk: boolean;
  executed: boolean;
  scoped_prompt: string | null;
  recheck_value: string | number | boolean | null;
  recheck_normalized_value: string | number | boolean | null;
  recheck_abstained: boolean;
  agrees_with_primary: boolean | null;
  check_nature: "consistency_check_same_model" | "not_executed";
  notes: string | null;
}

export interface RuleEvaluation {
  rule_id: string;
  rule_name: string;
  input_fields: string[];
  preconditions: string;
  calculation: string;
  expected_result: string | number | null;
  actual_result: string | number | null;
  tolerance: number | null;
  status: "PASS" | "FAIL" | "NOT_APPLICABLE";
  explanation: string;
}

export interface VerificationSignals {
  page_readable: boolean;
  model_abstained: boolean;
  ambiguity_flagged: boolean;
  evidence_sufficient: boolean;
  recheck_consistent: boolean | null;
  all_applicable_rules_passed: boolean;
  has_rule_failure: boolean;
  has_conflict: boolean;
}

export interface FieldResult {
  field_name: string;
  original_answer: string | number | boolean | null;
  normalized_answer: string | number | boolean | null;
  source_page: number | null;
  evidence_quote: string | null;
  evidence_status: QualitativeEvidenceStatus;
  targeted_recheck: RecheckAssessment;
  rule_results: RuleEvaluation[];
  decision: DecisionOutcome;
  explanation: string;
}

export interface VerifyResponse {
  verification_id: string;
  document_id: string;
  model_status: ModelAvailabilityState;
  field_results: FieldResult[];
  overall_decision: "PASS" | "PASS_WITH_WARNINGS" | "ACTION_REQUIRED" | "ABSTAINED_DOCUMENT";
  summary_counts: {
    verified: number;
    review_required: number;
    abstain: number;
  };
  rule_evaluations: RuleEvaluation[];
  processing_metadata: {
    request_id: string;
    model_id: string;
    provider: string;
    verification_mode: "standard" | "strict";
    latency_ms: number;
    created_at: string;
  };
}

export interface SystemStatusResponse {
  status: "ready" | "degraded";
  environment: string;
  patram: HealthResponse["patram"];
  last_benchmark_available: boolean;
  last_benchmark_run_mode: string | null;
  last_benchmark_timestamp: string | null;
}

export interface BenchmarkMetricSet {
  total_cases: number;
  exact_extraction_accuracy: number | null;
  field_precision: number | null;
  field_recall: number | null;
  silent_error_escape_rate: number | null;
  error_detection_recall: number | null;
  false_acceptance_rate: number | null;
  false_rejection_rate: number | null;
  correct_abstention_rate: number | null;
  coverage: number | null;
  evidence_support_rate: number | null;
  confusion_matrix?: Record<string, Record<string, number>>;
}

export interface BenchmarkSummary {
  metadata: {
    run_mode: string;
    model_version: string;
    prompt_version: string;
    dataset_version: string;
    run_timestamp: string;
    total_documents: number;
    total_cases: number;
  };
  baseline: {
    overall: BenchmarkMetricSet;
    per_category: Record<string, BenchmarkMetricSet>;
  };
  satyacheck: {
    overall: BenchmarkMetricSet;
    per_category: Record<string, BenchmarkMetricSet>;
  };
}
