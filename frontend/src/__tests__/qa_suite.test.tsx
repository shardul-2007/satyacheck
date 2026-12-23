import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import HomePage from "@/app/page";
import BenchmarksPage from "@/app/benchmarks/page";
import WorkspacePage from "@/app/workspace/page";
import { AuditReport } from "@/components/AuditReport";
import { DecisionBadge } from "@/components/DecisionBadge";
import { ProcessingTimeline } from "@/components/ProcessingTimeline";
import { UploadDropzone } from "@/components/UploadDropzone";
import * as api from "@/lib/api";
import type { BenchmarkSummary, VerifyResponse } from "@/types/audit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("SatyaCheck Complete Frontend QA Suite", () => {
  it("renders Homepage with Track 3 overview, 3 outcomes, and Verify CTA", () => {
    render(<HomePage />);
    expect(
      screen.getByRole("heading", { name: /The Trust Layer for AI Document Intelligence/i })
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Open Workspace/i })[0]).toHaveAttribute(
      "href",
      "/workspace"
    );
    expect(screen.getAllByText("VERIFIED").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("REVIEW_REQUIRED").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("ABSTAIN").length).toBeGreaterThanOrEqual(1);
  });

  it("handles valid file upload and displays processing progress", () => {
    const onFile = vi.fn();
    const { rerender } = render(
      <UploadDropzone
        onFileSelected={onFile}
        isUploading={false}
        progress={0}
        error={null}
      />
    );
    const dropzone = screen.getByRole("button", {
      name: /upload pdf, png, jpg, or jpeg document/i,
    });
    const input = dropzone.querySelector("input[type='file']") as HTMLInputElement;
    const pdf = new File(["%PDF-1.4"], "invoice.pdf", { type: "application/pdf" });
    fireEvent.change(input, { target: { files: [pdf] } });
    expect(onFile).toHaveBeenCalledWith(pdf);

    rerender(
      <UploadDropzone
        onFileSelected={onFile}
        isUploading={true}
        progress={65}
        error={null}
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent(/65%/);
  });

  it("renders ProcessingTimeline active, done, and error states", () => {
    render(
      <ProcessingTimeline
        stages={[
          { label: "1. Render", status: "done", detail: "2 pages" },
          { label: "2. Inference", status: "active" },
          { label: "3. Rules", status: "error", detail: "Timed out" },
        ]}
      />
    );
    expect(screen.getByText("1. Render")).toBeInTheDocument();
    expect(screen.getByText("2. Inference")).toBeInTheDocument();
    expect(screen.getByText("3. Rules")).toBeInTheDocument();
    expect(screen.getByText("Timed out")).toBeInTheDocument();
  });

  it("renders distinct visual styles for VERIFIED, REVIEW_REQUIRED, and ABSTAIN", () => {
    const { container, rerender } = render(<DecisionBadge decision="VERIFIED" />);
    expect(container.querySelector("span")?.className).toContain("text-[#2E7D6B]");

    rerender(<DecisionBadge decision="REVIEW_REQUIRED" />);
    expect(container.querySelector("span")?.className).toContain("text-[#A66300]");

    rerender(<DecisionBadge decision="ABSTAIN" />);
    expect(container.querySelector("span")?.className).toContain("text-[#B33A3A]");
  });

  it("renders AuditReport with field results and evidence page navigation link", () => {
    const report: VerifyResponse = {
      verification_id: "ver-123",
      document_id: "doc-456",
      model_status: "REAL MODEL AVAILABLE",
      overall_decision: "ACTION_REQUIRED",
      summary_counts: { verified: 1, review_required: 1, abstain: 0 },
      rule_evaluations: [],
      processing_metadata: {
        request_id: "req-1",
        model_id: "bharatgenai/Patram1.5-7B",
        provider: "vllm",
        verification_mode: "standard",
        latency_ms: 42.5,
        created_at: "2026-12-24T00:00:00Z",
      },
      field_results: [
        {
          field_name: "grand_total",
          original_answer: "INR 1,180.00",
          normalized_answer: 1180.0,
          source_page: 2,
          evidence_quote: "Grand Total: INR 1,180.00",
          evidence_status: "SUFFICIENT",
          targeted_recheck: {
            field_name: "grand_total",
            is_high_risk: true,
            executed: true,
            scoped_prompt: null,
            recheck_value: "INR 1,280.00",
            recheck_normalized_value: 1280.0,
            recheck_abstained: false,
            agrees_with_primary: false,
            check_nature: "consistency_check_same_model",
            notes: null,
          },
          rule_results: [],
          decision: "REVIEW_REQUIRED",
          explanation: "Review required: targeted recheck disagreed.",
        },
      ],
    };

    render(<AuditReport report={report} />);
    expect(screen.getByText(/Document Trust Status: ACTION_REQUIRED/)).toBeInTheDocument();
    expect(screen.getByText("grand_total")).toBeInTheDocument();
    expect(screen.getByText(/Grand Total: INR 1,180.00/)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Inspect Page 2 in Document Viewer/i });
    expect(link).toHaveAttribute("href", "/viewer?documentId=doc-456&page=2");
  });

  it("renders Workspace model unavailable state cleanly without faking processing", async () => {
    vi.spyOn(api, "fetchHealth").mockResolvedValueOnce({
      status: "degraded",
      service: "SatyaCheck API",
      version: "0.1.0",
      environment: "test",
      patram: {
        provider: "none",
        model_id: "bharatgenai/Patram1.5-7B",
        configured: false,
        reachable: false,
        availability_state: "MODEL NOT CONFIGURED",
        status: "NOT_CONFIGURED",
        detail: "Patram not configured.",
      },
    });
    render(<WorkspacePage />);
    await waitFor(() => {
      expect(screen.getByText("MODEL NOT CONFIGURED")).toBeInTheDocument();
    });
  });

  it("renders Benchmark Dashboard from API response", async () => {
    const mockSummary: BenchmarkSummary = {
      metadata: {
        run_mode: "FIXTURE_TEST_MODE_NOT_REAL_MODEL",
        model_version: "FIXTURE_TEST_MODE_NOT_REAL_MODEL",
        prompt_version: "patram_prompts_v1.0",
        dataset_version: "1.0.0",
        run_timestamp: "2026-12-24T00:00:00Z",
        total_documents: 50,
        total_cases: 550,
      },
      baseline: {
        overall: {
          total_cases: 550,
          exact_extraction_accuracy: 0.9,
          field_precision: 0.9,
          field_recall: 0.95,
          silent_error_escape_rate: 1.0,
          error_detection_recall: 0.0,
          false_acceptance_rate: 1.0,
          false_rejection_rate: 0.0,
          correct_abstention_rate: 0.0,
          coverage: 1.0,
          evidence_support_rate: 0.95,
        },
        per_category: {
          clean_correct: {
            total_cases: 55,
            exact_extraction_accuracy: 1.0,
            field_precision: 1.0,
            field_recall: 1.0,
            silent_error_escape_rate: null,
            error_detection_recall: null,
            false_acceptance_rate: null,
            false_rejection_rate: 0.0,
            correct_abstention_rate: null,
            coverage: 1.0,
            evidence_support_rate: 1.0,
          },
        },
      },
      satyacheck: {
        overall: {
          total_cases: 550,
          exact_extraction_accuracy: 0.9,
          field_precision: 0.98,
          field_recall: 0.98,
          silent_error_escape_rate: 0.0,
          error_detection_recall: 1.0,
          false_acceptance_rate: 0.0,
          false_rejection_rate: 0.0,
          correct_abstention_rate: 1.0,
          coverage: 0.97,
          evidence_support_rate: 0.95,
        },
        per_category: {
          clean_correct: {
            total_cases: 55,
            exact_extraction_accuracy: 1.0,
            field_precision: 1.0,
            field_recall: 1.0,
            silent_error_escape_rate: null,
            error_detection_recall: null,
            false_acceptance_rate: null,
            false_rejection_rate: 0.0,
            correct_abstention_rate: null,
            coverage: 1.0,
            evidence_support_rate: 1.0,
          },
        },
      },
    };
    vi.spyOn(api, "fetchLatestBenchmark").mockResolvedValueOnce(mockSummary);
    render(<BenchmarksPage />);
    await waitFor(() => {
      expect(screen.getByText(/Silent Error Challenge Benchmark/i)).toBeInTheDocument();
      expect(screen.getAllByText("0.00%").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("clean_correct")).toBeInTheDocument();
    });
  });
});
