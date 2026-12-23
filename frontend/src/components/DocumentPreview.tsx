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
      <div className="rounded-xl border border-[#E4DDD0] bg-white p-6 text-center text-xs text-[#57534E]">
        No rendered pages available.
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[200px_1fr]">
      <aside
        aria-label="Document Pages"
        className="space-y-2 rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/70 p-3"
      >
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
          Pages ({pages.length})
        </p>
        <div className="space-y-1.5">
          {pages.map((p) => (
            <button
              key={p.page_number}
              type="button"
              onClick={() => onSelectPage(p.page_number)}
              aria-current={p.page_number === current.page_number ? "true" : undefined}
              className={`w-full rounded-lg border p-2.5 text-left text-xs transition-colors ${
                p.page_number === current.page_number
                  ? "border-[#C25934] bg-[#FDF1EC] text-[#1C1917]"
                  : "border-[#E4DDD0] bg-white text-[#57534E] hover:border-[#D6CEC0]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">Page {p.page_number}</span>
                <span className="text-[10px]">
                  {p.quality?.readability_status ?? p.render_status}
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-[#57534E]">
                {p.image_dimensions.width}×{p.image_dimensions.height}px
              </p>
            </button>
          ))}
        </div>
      </aside>

      <div className="space-y-3 rounded-xl border border-[#E4DDD0] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
          <span className="font-medium text-[#1C1917]">
            Page {current.page_number} ({current.image_dimensions.width}×
            {current.image_dimensions.height})
          </span>
          <span>
            SHA-256:{" "}
            <code className="rounded bg-[#F3EFE6] px-1.5 py-0.5 text-[#1C1917]">
              {current.image_hash.slice(0, 12)}…
            </code>
          </span>
        </div>

        <div className="relative overflow-auto rounded-lg border border-[#E4DDD0] bg-[#FAF7F2] p-3">
          <div className="relative mx-auto w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${API_BASE_URL}${current.preview_url}`}
              alt={`Document page ${current.page_number}`}
              className="max-h-[640px] w-auto rounded border border-[#E4DDD0] bg-white object-contain shadow-sm"
            />
            {hasValidBox && highlightBox && (
              <div
                aria-label="Verified evidence bounding region"
                className="pointer-events-none absolute border-2 border-[#2F6F4E] bg-[#2F6F4E]/15"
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
          <div className="rounded-lg border border-[#E4DDD0] bg-[#F3EFE6]/60 p-3 text-xs text-[#57534E]">
            <span className="font-semibold text-[#1C1917]">
              Coordinate highlight unavailable:
            </span>{" "}
            SatyaCheck never fabricates bounding boxes.{" "}
            {evidenceQuote ? (
              <span>
                Page {current.page_number} quote:{" "}
                <q className="font-medium italic text-[#C25934]">{evidenceQuote}</q>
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
