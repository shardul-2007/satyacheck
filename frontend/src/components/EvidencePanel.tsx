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
    <div className="rounded-md border border-slate-800 bg-slate-950/70 p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
          <FileSearch className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
          Evidence Grounding ({qualitativeStatus})
        </span>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
          Locator: {evidence.locator_status}
        </span>
      </div>

      {evidence.evidence_missing ? (
        <div className="mt-2 flex items-start gap-2 text-red-300">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Evidence unavailable: {evidence.notes[0] ?? "Source page or quote missing."}
          </span>
        </div>
      ) : (
        <div className="mt-2 space-y-1.5 text-slate-300">
          <p>
            <span className="text-slate-400">Source Page:</span>{" "}
            {evidence.source_page !== null ? `Page ${evidence.source_page}` : "Unavailable"}
          </p>
          <p>
            <span className="text-slate-400">Verbatim Quote:</span>{" "}
            {evidence.evidence_quote ? (
              <q className="italic text-slate-100">{evidence.evidence_quote}</q>
            ) : (
              <span className="text-amber-300">Unavailable</span>
            )}
          </p>
          {evidence.is_self_reported_only && (
            <p className="text-[11px] text-slate-400">
              Note: Model-reported quote is cross-checked, not treated as independent ground truth.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
