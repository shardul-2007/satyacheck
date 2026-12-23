"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, FileSearch, FileText, Hash, Layers, Loader2, Quote, Search } from "lucide-react";

import { DocumentPreview } from "@/components/DocumentPreview";
import { fetchDocument } from "@/lib/api";
import type { DocumentRecord } from "@/types/document";

function ViewerInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const documentId = searchParams.get("documentId") ?? "";
  const initialPage = Number(searchParams.get("page") ?? "1") || 1;
  const quote = searchParams.get("quote");

  const [inputDocId, setInputDocId] = useState(documentId);
  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [activePage, setActivePage] = useState(initialPage);
  const [loading, setLoading] = useState(Boolean(documentId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInputDocId(documentId);
    if (!documentId) {
      setDoc(null);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    fetchDocument(documentId)
      .then((d) => {
        setDoc(d);
        setActivePage(initialPage);
      })
      .catch((err) => {
        setDoc(null);
        setError(err instanceof Error ? err.message : "Failed to load document");
      })
      .finally(() => setLoading(false));
  }, [documentId, initialPage]);

  const handleLoadDocument = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputDocId.trim();
    if (!trimmed) return;
    router.push(`/viewer?documentId=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleLoadDocument}
        className="flex flex-col gap-3 rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-4 shadow-xs sm:flex-row sm:items-end"
      >
        <div className="flex-1 space-y-1.5">
          <label
            htmlFor="viewer-document-id"
            className="block text-xs font-semibold uppercase tracking-wider text-[#57534E]"
          >
            Document ID
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]"
              aria-hidden="true"
            />
            <input
              id="viewer-document-id"
              type="text"
              value={inputDocId}
              onChange={(e) => setInputDocId(e.target.value)}
              placeholder="Paste a document ID from the Workspace (e.g. doc_...)"
              className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] py-2 pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#D95D39] focus:outline-none"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={!inputDocId.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D95D39] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B84726] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Load Document <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>

      {!documentId && (
        <div className="rounded-xl border border-dashed border-[#D6CEC0] bg-[#FFFFFF] p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#E4DDD0] bg-[#FAF8F4] text-[#D95D39]">
            <FileSearch className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-serif text-lg font-semibold text-[#1C1917]">
            No document loaded for inspection
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#57534E]">
            Upload a synthetic PDF or image in the Workspace to obtain a temporary Document ID, or
            paste an active Document ID above. SatyaCheck never fabricates extracted text or
            bounding coordinates.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#292524]"
            >
              Open Workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/status"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE6]"
            >
              Check System Status
            </Link>
          </div>
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2 rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-6 text-xs text-[#57534E]">
          <Loader2 className="h-4 w-4 animate-spin text-[#D95D39]" aria-hidden="true" />
          Loading rendered document pages from backend…
        </div>
      )}

      {!loading && documentId && (error || !doc) && (
        <div
          role="alert"
          className="rounded-xl border border-[#E8B8B8] bg-[#FDF0F0] p-5 text-xs text-[#B33A3A]"
        >
          <p className="font-semibold">Unable to load document</p>
          <p className="mt-1 leading-relaxed text-[#57534E]">
            {error ?? "Document not found or temporary session expired."}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Link href="/workspace" className="font-semibold text-[#D95D39] hover:underline">
              Upload a new document →
            </Link>
            <Link href="/status" className="font-semibold text-[#1C1917] hover:underline">
              System Status →
            </Link>
          </div>
        </div>
      )}

      {!loading && doc && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/60 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-2.5">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D39]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                  Filename
                </p>
                <p className="truncate font-medium text-[#1C1917]">{doc.original_filename}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D39]" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                  Pages & Format
                </p>
                <p className="font-medium text-[#1C1917]">
                  {doc.page_count} page{doc.page_count === 1 ? "" : "s"} · {doc.file_type.toUpperCase()}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Hash className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D39]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                  File SHA-256
                </p>
                <p className="truncate font-mono text-[11px] text-[#1C1917]">
                  {doc.file_sha256.slice(0, 16)}…
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D39]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                  Status
                </p>
                <p className="font-medium text-[#1C1917]">{doc.processing_status}</p>
              </div>
            </div>
          </div>

          <DocumentPreview
            pages={doc.pages}
            activePage={activePage}
            onSelectPage={setActivePage}
            evidenceQuote={quote}
          />
        </div>
      )}
    </div>
  );
}

export default function DocumentViewerPage() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div className="border-b border-[#E4DDD0] pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D95D39]">
          Evidence Inspection
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">Document Viewer</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#57534E]">
          Inspect rendered document pages with zoom and page navigation. Coordinate highlights
          render only when genuinely available; otherwise SatyaCheck displays page numbers and
          verbatim evidence quotes.
        </p>
      </div>
      <Suspense fallback={<div className="text-xs text-[#57534E]">Loading viewer…</div>}>
        <ViewerInner />
      </Suspense>
    </main>
  );
}
