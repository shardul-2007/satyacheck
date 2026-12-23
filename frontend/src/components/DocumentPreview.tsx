"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import type { DocumentPage } from "@/types/document";

export interface DocumentPreviewProps {
  pages: DocumentPage[];
  activePage: number;
  onSelectPage: (pageNumber: number) => void;
  highlightBox?: number[] | null;
  evidenceQuote?: string | null;
}

const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 25;

export function DocumentPreview({
  pages,
  activePage,
  onSelectPage,
  highlightBox = null,
  evidenceQuote = null,
}: DocumentPreviewProps) {
  const [zoom, setZoom] = useState<number | "fit">("fit");
  const currentIndex = pages.findIndex((p) => p.page_number === activePage);
  const resolvedIndex = currentIndex >= 0 ? currentIndex : 0;
  const current = pages[resolvedIndex];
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

  const prevPage = resolvedIndex > 0 ? pages[resolvedIndex - 1] : null;
  const nextPage = resolvedIndex < pages.length - 1 ? pages[resolvedIndex + 1] : null;
  const numericZoom = zoom === "fit" ? 100 : zoom;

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
                  ? "border-[#D95D39] bg-[#FDF1EC] text-[#1C1917]"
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DDD0] pb-3 text-xs text-[#57534E]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#1C1917]">
              Page {current.page_number} of {pages.length}
            </span>
            <span className="text-[#78716C]">
              ({current.image_dimensions.width}×{current.image_dimensions.height})
            </span>
            <span className="hidden sm:inline">
              · SHA-256:{" "}
              <code className="rounded bg-[#F3EFE6] px-1.5 py-0.5 text-[#1C1917]">
                {current.image_hash.slice(0, 12)}…
              </code>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] p-0.5">
              <button
                type="button"
                aria-label="Previous page"
                disabled={!prevPage}
                onClick={() => prevPage && onSelectPage(prevPage.page_number)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={!nextPage}
                onClick={() => nextPage && onSelectPage(nextPage.page_number)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div
              role="group"
              aria-label="Zoom controls"
              className="inline-flex items-center rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] p-0.5"
            >
              <button
                type="button"
                aria-label="Zoom out"
                disabled={numericZoom <= MIN_ZOOM}
                onClick={() => setZoom(Math.max(MIN_ZOOM, numericZoom - ZOOM_STEP))}
                className="rounded-md p-1 text-[#1C1917] hover:bg-[#F3EFE6] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(100)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  zoom === 100
                    ? "bg-white text-[#1C1917] shadow-xs"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                {zoom === "fit" ? "100%" : `${zoom}%`}
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                disabled={numericZoom >= MAX_ZOOM}
                onClick={() => setZoom(Math.min(MAX_ZOOM, numericZoom + ZOOM_STEP))}
                className="rounded-md p-1 text-[#1C1917] hover:bg-[#F3EFE6] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Fit to container"
                onClick={() => setZoom("fit")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                  zoom === "fit"
                    ? "bg-white text-[#1C1917] shadow-xs"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                Fit
              </button>
            </div>
          </div>
        </div>

        <div className="relative overflow-auto rounded-lg border border-[#E4DDD0] bg-[#FAF8F4] p-3">
          <div
            className="relative mx-auto w-fit transition-transform duration-150"
            style={
              zoom === "fit"
                ? undefined
                : { width: `${zoom}%`, minWidth: zoom > 100 ? `${zoom}%` : undefined }
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${API_BASE_URL}${current.preview_url}`}
              alt={`Document page ${current.page_number}`}
              className={`rounded border border-[#E4DDD0] bg-white object-contain shadow-sm ${
                zoom === "fit" ? "max-h-[640px] w-auto" : "w-full h-auto"
              }`}
            />
            {hasValidBox && highlightBox && (
              <div
                aria-label="Verified evidence bounding region"
                className="pointer-events-none absolute border-2 border-[#2E7D6B] bg-[#2E7D6B]/15"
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
                <q className="font-medium italic text-[#D95D39]">{evidenceQuote}</q>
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
