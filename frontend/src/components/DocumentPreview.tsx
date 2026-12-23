"use client";

import React from "react";
import { API_BASE_URL } from "@/lib/api";
import type { DocumentPage } from "@/types/document";

export interface DocumentPreviewProps {
  pages: DocumentPage[];
  activePage: number;
  onSelectPage: (pageNumber: number) => void;
  highlightBox?: number[] | null;
  evidenceQuote?: string | null;
}

export function DocumentPreview({
  pages,
  activePage,
  onSelectPage,
  highlightBox = null,
  evidenceQuote = null,
}: DocumentPreviewProps) {
  const current = pages.find((p) => p.page_number === activePage) ?? pages[0];
  const hasValidBox =
    Array.isArray(highlightBox) &&
    highlightBox.length === 4 &&
    highlightBox.every((n) => typeof n === "number" && n >= 0 && n <= 1);

  if (!current) {
    return (
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-6 text-center text-xs text-slate-400">
        No rendered pages available.
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[200px_1fr]">
      <aside
        aria-label="Document Pages"
        className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-3"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Pages ({pages.length})
        </p>
        <div className="space-y-1.5">
          {pages.map((p) => (
            <button
              key={p.page_number}
              type="button"
              onClick={() => onSelectPage(p.page_number)}
              aria-current={p.page_number === current.page_number ? "true" : undefined}
              className={`w-full rounded-md border p-2 text-left text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                p.page_number === current.page_number
                  ? "border-indigo-500 bg-indigo-950/40 text-slate-100"
                  : "border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">Page {p.page_number}</span>
                <span className="text-[10px]">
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

      <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Page {current.page_number} ({current.image_dimensions.width}×
            {current.image_dimensions.height})
          </span>
          <span>
            SHA-256: <code className="text-slate-300">{current.image_hash.slice(0, 12)}…</code>
          </span>
        </div>

        <div className="relative overflow-auto rounded border border-slate-800 bg-slate-950 p-2">
          <div className="relative mx-auto w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${API_BASE_URL}${current.preview_url}`}
              alt={`Document page ${current.page_number}`}
              className="max-h-[640px] w-auto object-contain"
            />
            {hasValidBox && highlightBox && (
              <div
                aria-label="Verified evidence bounding region"
                className="pointer-events-none absolute border-2 border-emerald-400 bg-emerald-400/15"
                style={{
                  left: `${highlightBox[0] * 100}%`,
                  top: `${highlightBox[1] * 100}%`,
                  width: `${(highlightBox[2] - highlightBox[0]) * 100}%`,
                  height: `${(highlightBox[3] - highlightBox[1]) * 100}%`,
                }}
              />
            )}
          </div>
        </div>

        {!hasValidBox && (
          <div className="rounded-md border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-300">
            <span className="font-medium text-slate-200">
              Coordinate highlight unavailable:
            </span>{" "}
            SatyaCheck never fabricates bounding boxes.{" "}
            {evidenceQuote ? (
              <span>
                Page {current.page_number} quote:{" "}
                <q className="italic text-indigo-300">{evidenceQuote}</q>
              </span>
            ) : (
              <span>Inspect Page {current.page_number} directly above.</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
