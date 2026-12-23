"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  RotateCcw,
  ShieldAlert,
  Upload,
} from "lucide-react";

import { API_BASE_URL, deleteDocument, uploadDocument } from "@/lib/api";
import type { DocumentRecord } from "@/types/document";

const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg"];
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

function validateClientFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasValidExt) {
    return `Unsupported file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`;
  }
  if (file.size === 0) {
    return "Selected file is empty.";
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return "File exceeds the 25 MB upload limit.";
  }
  return null;
}

export function DocumentUpload() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [activePage, setActivePage] = useState<number>(1);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    const validationError = validateClientFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsProcessing(true);
    setProgress(10);
    try {
      const uploaded = await uploadDocument(file, (pct) => setProgress(pct));
      setDoc(uploaded);
      setActivePage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        void handleFile(file);
      }
    },
    [handleFile]
  );

  const handleReset = useCallback(async () => {
    if (doc) {
      try {
        await deleteDocument(doc.document_id);
      } catch {
        // Ignore cleanup errors on reset
      }
    }
    setDoc(null);
    setError(null);
    setProgress(0);
    setActivePage(1);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, [doc]);

  const selectedPage = doc?.pages.find((p) => p.page_number === activePage) ?? doc?.pages[0];

  return (
    <section className="mt-8 space-y-6">
      {!doc ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
          }}
          className={`cursor-pointer rounded-lg border-2 border-dashed p-10 text-center transition-colors ${
            isDragging
              ? "border-indigo-400 bg-indigo-950/30"
              : "border-slate-700 bg-slate-900/60 hover:border-slate-500"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          <Upload className="mx-auto h-8 w-8 text-indigo-400" />
          <p className="mt-3 text-sm font-medium text-slate-100">
            Drag and drop a synthetic or public document here, or click to browse
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Supported: PDF, PNG, JPG, JPEG · Max 25 MB · Stored temporarily outside public/
          </p>

          {isProcessing && (
            <div className="mx-auto mt-6 max-w-md">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Validating & rendering pages…</span>
                <span>{progress}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-indigo-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-900/80 p-4">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-indigo-400" />
              <div>
                <p className="text-sm font-medium text-slate-100">{doc.original_filename}</p>
                <p className="text-xs text-slate-400">
                  {doc.file_type.toUpperCase()} · {doc.page_count}{" "}
                  {doc.page_count === 1 ? "page" : "pages"} · SHA-256:{" "}
                  <code className="text-slate-300">{doc.file_sha256.slice(0, 12)}…</code>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {doc.processing_status === "PATRAM_COMPLETE" ? (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-950/70 px-2.5 py-1 text-xs font-medium text-emerald-300 ring-1 ring-emerald-700/50">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Patram 1.5 Complete
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-950/70 px-2.5 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-700/50">
                  <AlertTriangle className="h-3.5 w-3.5" /> {doc.processing_status}
                </span>
              )}

              <button
                type="button"
                onClick={() => void handleReset()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Remove / Reset
              </button>
            </div>
          </div>

          {doc.patram_note && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-800/60 bg-amber-950/30 p-3 text-xs text-amber-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{doc.patram_note}</span>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
            <aside className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Pages ({doc.page_count})
              </p>
              <div className="space-y-2">
                {doc.pages.map((p) => (
                  <button
                    key={p.page_number}
                    type="button"
                    onClick={() => setActivePage(p.page_number)}
                    className={`w-full rounded-md border p-2 text-left text-xs transition-colors ${
                      p.page_number === selectedPage?.page_number
                        ? "border-indigo-500 bg-indigo-950/40 text-slate-100"
                        : "border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Page {p.page_number}</span>
                      <span className="text-[10px] text-slate-400">
                        {p.quality?.readability_status ?? p.render_status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {p.image_dimensions.width}×{p.image_dimensions.height}px
                    </p>
                  </button>
                ))}
              </div>
            </aside>

            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
              {selectedPage && (
                <div>
                  <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Page {selectedPage.page_number} Preview ({selectedPage.image_dimensions.width}×
                      {selectedPage.image_dimensions.height})
                    </span>
                    <span>
                      Hash: <code>{selectedPage.image_hash.slice(0, 12)}…</code>
                    </span>
                  </div>
                  <div className="overflow-auto rounded border border-slate-800 bg-slate-950 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`${API_BASE_URL}${selectedPage.preview_url}`}
                      alt={`Page ${selectedPage.page_number}`}
                      className="mx-auto max-h-[640px] w-auto object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-800/70 bg-red-950/40 p-3 text-xs text-red-200">
          {error}
        </div>
      )}
    </section>
  );
}
