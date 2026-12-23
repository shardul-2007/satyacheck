import React from "react";
import { AlertCircle, FileSearch } from "lucide-react";

import type { EvidenceAssessment, QualitativeEvidenceStatus } from "@/types/audit";

export function EvidencePanel({
  evidence,
  qualitativeStatus,
}: {
  evidence: EvidenceAssessment;
  qualitativeStatus: QualitativeEvidenceStatus;
}) {
  return (
    <div className="rounded-lg border border-[#E4DDD0] bg-[#FAF7F2] p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917]">
          <FileSearch className="h-3.5 w-3.5 text-[#C25934]" aria-hidden="true" />
          Evidence Grounding ({qualitativeStatus})
        </span>
        <span className="rounded bg-[#F3EFE6] px-2 py-0.5 font-mono text-[10px] text-[#57534E]">
          Locator: {evidence.locator_status}
        </span>
      </div>

      {evidence.evidence_missing ? (
        <div className="mt-2 flex items-start gap-2 text-[#B33A3A]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Evidence unavailable: {evidence.notes[0] ?? "Source page or quote missing."}
          </span>
        </div>
      ) : (
        <div className="mt-2 space-y-1.5 text-[#57534E]">
          <p>
            <span className="font-medium text-[#1C1917]">Source Page:</span>{" "}
            {evidence.source_page !== null ? `Page ${evidence.source_page}` : "Unavailable"}
          </p>
          <p>
            <span className="font-medium text-[#1C1917]">Verbatim Quote:</span>{" "}
            {evidence.evidence_quote ? (
              <q className="italic text-[#1C1917]">{evidence.evidence_quote}</q>
            ) : (
              <span className="text-[#B4690E]">Unavailable</span>
            )}
          </p>
          {evidence.is_self_reported_only && (
            <p className="text-[11px] text-[#57534E]">
              Note: Model-reported quote is cross-checked, not treated as independent ground truth.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
