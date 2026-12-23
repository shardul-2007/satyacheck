"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { DocumentPreview } from "@/components/DocumentPreview";
import { fetchDocument } from "@/lib/api";
import type { DocumentRecord } from "@/types/document";

function ViewerInner() {
  const searchParams = useSearchParams();
  const documentId = searchParams.get("documentId") ?? "";
  const initialPage = Number(searchParams.get("page") ?? "1") || 1;
  const quote = searchParams.get("quote");

  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [activePage, setActivePage] = useState(initialPage);
  const [loading, setLoading] = useState(Boolean(documentId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!documentId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchDocument(documentId)
      .then((d) => {
        setDoc(d);
        setActivePage(initialPage);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load document"))
      .finally(() => setLoading(false));
  }, [documentId, initialPage]);

  if (!documentId) {
    return (
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-6 text-xs text-slate-300">
        No document selected. Upload a document in the{" "}
        <Link href="/workspace" className="text-indigo-400 hover:underline">
          Workspace
        </Link>{" "}
        to inspect its rendered pages.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" /> Loading document pages…
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-800/70 bg-red-950/40 p-4 text-xs text-red-200"
      >
        {error ?? "Document not found."}
      </div>
    );
  }

  return (
    <DocumentPreview
      pages={doc.pages}
      activePage={activePage}
      onSelectPage={setActivePage}
      evidenceQuote={quote}
    />
  );
}

export default function DocumentViewerPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">Document Viewer</h1>
        <p className="mt-1 text-xs text-slate-400">
          Inspect rendered document pages. Coordinate highlights appear only when genuinely
          available; otherwise SatyaCheck displays page numbers and verbatim quotes.
        </p>
      </div>
      <Suspense fallback={<div className="text-xs text-slate-400">Loading viewer…</div>}>
        <ViewerInner />
      </Suspense>
    </main>
  );
}
