"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Play, RotateCcw } from "lucide-react";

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
  const [localPreview, setLocalPreview] = useState<{
    name: string;
    sizeBytes: number;
    mimeType: string;
    objectUrl: string | null;
    isImage: boolean;
  } | null>(null);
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
      .catch((err) => setHealthError(err instanceof Error ? err.message : "Unavailable"))
      .finally(() => setHealthLoading(false));
  }, []);

  useEffect(() => {
    return () => {
      if (localPreview?.objectUrl) {
        URL.revokeObjectURL(localPreview.objectUrl);
      }
    };
  }, [localPreview]);

  const modelReady = health?.patram.availability_state === "REAL MODEL AVAILABLE";
  const backendConnected = Boolean(health);

  const loadLocalPreview = (file: File) => {
    if (localPreview?.objectUrl) {
      URL.revokeObjectURL(localPreview.objectUrl);
    }
    const isImage = file.type.startsWith("image/") || /\.(png|jpe?g)$/i.test(file.name);
    const objectUrl = typeof URL !== "undefined" && URL.createObjectURL ? URL.createObjectURL(file) : null;
    setLocalPreview({
      name: file.name,
      sizeBytes: file.size,
      mimeType: file.type || "application/pdf",
      objectUrl,
      isImage,
    });
  };

  const handleFileSelected = async (file: File) => {
    setUploadError(null);
    setVerifyError(null);
    setAuditReport(null);

    if (!backendConnected) {
      loadLocalPreview(file);
      return;
    }

    setIsUploading(true);
    setUploadProgress(15);
    try {
      const uploaded = await uploadDocument(file, (pct) => setUploadProgress(pct));
      setDoc(uploaded);
      setLocalPreview(null);
      setActivePage(1);
    } catch {
      // If backend connection fails mid-upload, keep a local preview instead of an alarming error.
      loadLocalPreview(file);
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = async () => {
    if (doc) {
      await deleteDocument(doc.document_id).catch(() => {});
    }
    if (localPreview?.objectUrl) {
      URL.revokeObjectURL(localPreview.objectUrl);
    }
    setDoc(null);
    setLocalPreview(null);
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

  const hasDocument = Boolean(doc || localPreview);

  const stages: TimelineStage[] = [
    {
      label: "1. Document Validation & Page Rendering",
      status: doc ? "done" : localPreview ? "active" : isUploading ? "active" : "pending",
      detail: doc
        ? `${doc.page_count} page(s) rendered`
        : localPreview
          ? `Loaded locally (${localPreview.name}). Backend required for server-side PDF rendering.`
          : undefined,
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
        ? "Requires live SatyaCheck API + Patram 1.5 model."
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
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D95D39]">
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
        {hasDocument && (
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

      {!hasDocument ? (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <UploadDropzone
            onFileSelected={(f) => void handleFileSelected(f)}
            isUploading={isUploading}
            progress={uploadProgress}
            error={uploadError}
          />
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5 text-xs shadow-sm">
              <h2 className="font-serif text-base font-semibold text-[#1C1917]">
                Verification Pipeline
              </h2>
              <p className="mt-1 text-[#57534E]">
                Every uploaded document is validated by magic bytes, rendered into page PNGs
                outside public/, and evaluated across evidence, consistency, and deterministic
                rules.
              </p>
            </div>
            <ProcessingTimeline stages={stages} />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            {doc ? (
              <DocumentPreview
                pages={doc.pages}
                activePage={activePage}
                onSelectPage={setActivePage}
              />
            ) : localPreview ? (
              <div className="space-y-3 rounded-xl border border-[#E4DDD0] bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DDD0] pb-3 text-xs text-[#57534E]">
                  <div className="flex items-center gap-2 font-medium text-[#1C1917]">
                    <FileText className="h-4 w-4 text-[#D95D39]" aria-hidden="true" />
                    <span>{localPreview.name}</span>
                  </div>
                  <span>
                    {(localPreview.sizeBytes / 1024).toFixed(1)} KB · Local browser preview
                  </span>
                </div>
                <div className="overflow-auto rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] p-3">
                  {localPreview.isImage && localPreview.objectUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={localPreview.objectUrl}
                      alt={`Local preview of ${localPreview.name}`}
                      className="mx-auto max-h-[600px] w-auto rounded border border-[#E4DDD0] bg-white object-contain shadow-sm"
                    />
                  ) : localPreview.objectUrl ? (
                    <object
                      data={localPreview.objectUrl}
                      type="application/pdf"
                      className="h-[560px] w-full rounded border border-[#E4DDD0] bg-white"
                    >
                      <p className="p-6 text-center text-xs text-[#57534E]">
                        PDF selected locally ({localPreview.name}). Connect the SatyaCheck backend
                        API to render individual pages and run verification.
                      </p>
                    </object>
                  ) : (
                    <p className="p-6 text-center text-xs text-[#57534E]">
                      Selected locally ({localPreview.name}).
                    </p>
                  )}
                </div>
              </div>
            ) : null}

            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border border-[#E4DDD0] bg-white p-5 text-xs shadow-sm">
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
                    className="w-full rounded-lg border border-[#D6CEC0] bg-[#FAF8F4] px-2.5 py-2 text-[#1C1917]"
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
                      className="w-full rounded-lg border border-[#D6CEC0] bg-[#FAF8F4] px-2.5 py-2 text-[#1C1917]"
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
                      className="w-full rounded-lg border border-[#D6CEC0] bg-[#FAF8F4] px-2.5 py-2 text-[#1C1917]"
                    />
                  </label>
                )}

                <button
                  type="button"
                  disabled={!doc || !modelReady || isVerifying}
                  onClick={() => void handleVerify()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D95D39] px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#BE4B2A] disabled:cursor-not-allowed disabled:bg-[#E4DDD0] disabled:text-[#57534E]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {isVerifying ? "Running Patram + SatyaCheck…" : "Start Verification"}
                </button>

                {!modelReady && (
                  <p className="text-[11px] font-medium text-[#A66300]">
                    Verification disabled until the SatyaCheck API &amp; Patram 1.5 model are
                    available.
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
                  className="text-xs font-semibold text-[#D95D39] hover:underline"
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
