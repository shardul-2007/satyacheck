"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Play, RotateCcw } from "lucide-react";

import { AuditReport } from "@/components/AuditReport";
import { DocumentPreview } from "@/components/DocumentPreview";
import { ModelStatus } from "@/components/ModelStatus";
import { ProcessingTimeline, type TimelineStage } from "@/components/ProcessingTimeline";
import { UploadDropzone } from "@/components/UploadDropzone";
import {
  deleteDocument,
  fetchHealth,
  runVerification,
  uploadDocument,
} from "@/lib/api";
import type { HealthResponse, VerifyResponse } from "@/types/audit";
import type { DocumentRecord } from "@/types/document";

export default function WorkspacePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);

  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [mode, setMode] = useState<"invoice" | "form" | "custom" | "question">("invoice");
  const [customFields, setCustomFields] = useState("invoice_number, grand_total");
  const [question, setQuestion] = useState("");

  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [auditReport, setAuditReport] = useState<VerifyResponse | null>(null);

  useEffect(() => {
    fetchHealth()
      .then((h) => setHealth(h))
      .catch((err) => setHealthError(err instanceof Error ? err.message : "Failed to load health"))
      .finally(() => setHealthLoading(false));
  }, []);

  const modelReady = health?.patram.availability_state === "REAL MODEL AVAILABLE";

  const handleFileSelected = async (file: File) => {
    setUploadError(null);
    setVerifyError(null);
    setAuditReport(null);
    setIsUploading(true);
    setUploadProgress(15);
    try {
      const uploaded = await uploadDocument(file, (pct) => setUploadProgress(pct));
      setDoc(uploaded);
      setActivePage(1);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = async () => {
    if (doc) {
      await deleteDocument(doc.document_id).catch(() => {});
    }
    setDoc(null);
    setAuditReport(null);
    setUploadError(null);
    setVerifyError(null);
    setUploadProgress(0);
  };

  const handleVerify = async () => {
    if (!doc) return;
    setVerifyError(null);
    setIsVerifying(true);
    try {
      const report = await runVerification({
        document_id: doc.document_id,
        extraction_template: mode === "question" ? "invoice" : mode,
        selected_fields:
          mode === "custom"
            ? customFields
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        question: mode === "question" ? question.trim() : undefined,
        verification_mode: "standard",
      });
      setAuditReport(report);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setIsVerifying(false);
    }
  };

  const stages: TimelineStage[] = [
    {
      label: "1. Document Validation & Page Rendering",
      status: doc ? "done" : isUploading ? "active" : "pending",
      detail: doc ? `${doc.page_count} page(s) rendered` : undefined,
    },
    {
      label: "2. Patram 1.5 Inference",
      status: auditReport
        ? "done"
        : verifyError
          ? "error"
          : isVerifying
            ? "active"
            : "pending",
      detail: !modelReady
        ? "Blocked: real Patram 1.5 model is not configured or available."
        : undefined,
    },
    {
      label: "3. Evidence, Recheck & Deterministic Rules",
      status: auditReport ? "done" : isVerifying ? "active" : "pending",
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DDD0] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C25934]">
            Document Intelligence Workspace
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
            Verification Workspace
          </h1>
          <p className="mt-1 text-xs text-[#57534E]">
            Upload a synthetic or permitted public document, inspect rendered pages, and run
            Patram 1.5 + SatyaCheck verification.
          </p>
        </div>
        {doc && (
          <button
            type="button"
            onClick={() => void handleReset()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEC0] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE6]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Remove / Reset
          </button>
        )}
      </div>

      <ModelStatus health={health} loading={healthLoading} error={healthError} />

      {!doc ? (
        <UploadDropzone
          onFileSelected={(f) => void handleFileSelected(f)}
          isUploading={isUploading}
          progress={uploadProgress}
          error={uploadError}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <DocumentPreview
              pages={doc.pages}
              activePage={activePage}
              onSelectPage={setActivePage}
            />

            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-sm">
                <h2 className="font-serif text-base font-semibold text-[#1C1917]">
                  Verification Task
                </h2>

                <label className="block space-y-1">
                  <span className="font-medium text-[#57534E]">Extraction Mode / Template</span>
                  <select
                    value={mode}
                    onChange={(e) =>
                      setMode(e.target.value as "invoice" | "form" | "custom" | "question")
                    }
                    className="w-full rounded-lg border border-[#D6CEC0] bg-[#FAF7F2] px-2.5 py-2 text-[#1C1917]"
                  >
                    <option value="invoice">Invoice Template (9 fields)</option>
                    <option value="form">Administrative Form Template</option>
                    <option value="custom">Custom Field List</option>
                    <option value="question">Single Question (VQA)</option>
                  </select>
                </label>

                {mode === "custom" && (
                  <label className="block space-y-1">
                    <span className="font-medium text-[#57534E]">Comma-separated fields</span>
                    <input
                      type="text"
                      value={customFields}
                      onChange={(e) => setCustomFields(e.target.value)}
                      className="w-full rounded-lg border border-[#D6CEC0] bg-[#FAF7F2] px-2.5 py-2 text-[#1C1917]"
                    />
                  </label>
                )}

                {mode === "question" && (
                  <label className="block space-y-1">
                    <span className="font-medium text-[#57534E]">Question for Patram 1.5</span>
                    <textarea
                      rows={3}
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="e.g., What is the exact grand total printed on page 1?"
                      className="w-full rounded-lg border border-[#D6CEC0] bg-[#FAF7F2] px-2.5 py-2 text-[#1C1917]"
                    />
                  </label>
                )}

                <button
                  type="button"
                  disabled={!modelReady || isVerifying}
                  onClick={() => void handleVerify()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C25934] px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#A84927] disabled:cursor-not-allowed disabled:bg-[#E4DDD0] disabled:text-[#57534E]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {isVerifying ? "Running Patram + SatyaCheck…" : "Start Verification"}
                </button>

                {!modelReady && (
                  <p className="text-[11px] font-medium text-[#B4690E]">
                    Verification disabled: Patram 1.5 is not configured or reachable. SatyaCheck
                    never fakes model inference.
                  </p>
                )}

                {verifyError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#E8B8B8] bg-[#FDF0F0] p-2.5 text-[#B33A3A]"
                  >
                    {verifyError}
                  </div>
                )}
              </div>

              <ProcessingTimeline stages={stages} />
            </div>
          </div>

          {auditReport && (
            <div className="space-y-3 border-t border-[#E4DDD0] pt-6">
              <div className="flex justify-end">
                <Link
                  href={`/results/${auditReport.verification_id}`}
                  className="text-xs font-semibold text-[#C25934] hover:underline"
                >
                  Open Dedicated Audit Report Page →
                </Link>
              </div>
              <AuditReport report={auditReport} />
            </div>
          )}
        </div>
      )}
    </main>
  );
}
