import React from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

import { DecisionBadge } from "@/components/DecisionBadge";
import { EvidencePanel } from "@/components/EvidencePanel";
import { RuleCheckList } from "@/components/RuleCheckList";
import type { FieldResult } from "@/types/audit";

export function FieldResultCard({
  entry,
  documentId,
}: {
  entry: FieldResult;
  documentId: string;
}) {
  const evidenceMissing = entry.source_page === null || !entry.evidence_quote;
  return (
    <article className="space-y-3 rounded-xl border border-[#E4DDD0] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-mono text-sm font-semibold text-[#1C1917]">{entry.field_name}</h3>
          <p className="mt-0.5 text-xs text-[#57534E]">{entry.explanation}</p>
        </div>
        <DecisionBadge decision={entry.decision} />
      </div>

      <div className="grid gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-lg border border-[#E4DDD0] bg-[#FAF7F2] p-2.5">
          <p className="text-[11px] font-medium text-[#57534E]">Original Patram Answer</p>
          <p className="mt-1 font-mono font-semibold text-[#1C1917]">
            {entry.original_answer !== null
              ? String(entry.original_answer)
              : "null (Abstained)"}
          </p>
        </div>
        <div className="rounded-lg border border-[#E4DDD0] bg-[#FAF7F2] p-2.5">
          <p className="text-[11px] font-medium text-[#57534E]">Normalized Value</p>
          <p className="mt-1 font-mono font-semibold text-[#1C1917]">
            {entry.normalized_answer !== null ? String(entry.normalized_answer) : "N/A"}
          </p>
        </div>
        <div className="rounded-lg border border-[#E4DDD0] bg-[#FAF7F2] p-2.5">
          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#57534E]">
            <RefreshCw className="h-3 w-3 text-[#C25934]" aria-hidden="true" /> Targeted Recheck
          </p>
          <p className="mt-1 font-mono font-semibold text-[#1C1917]">
            {entry.targeted_recheck.executed
              ? `${entry.targeted_recheck.recheck_value ?? "null"} (${
                  entry.targeted_recheck.agrees_with_primary ? "Agrees" : "Disagrees"
                })`
              : "Not executed"}
          </p>
          {entry.targeted_recheck.executed && (
            <p className="mt-0.5 text-[10px] text-[#57534E]">Same-model consistency check</p>
          )}
        </div>
      </div>

      <EvidencePanel
        qualitativeStatus={entry.evidence_status}
        evidence={{
          field_name: entry.field_name,
          source_page: entry.source_page,
          page_exists: entry.source_page !== null,
          evidence_quote: entry.evidence_quote,
          quote_present: Boolean(entry.evidence_quote),
          answer_supported_by_quote: !evidenceMissing,
          evidence_missing: evidenceMissing,
          conflicting_evidence: entry.evidence_status === "CONFLICTING",
          unsupported_transformation: false,
          original_value: entry.original_answer,
          normalized_value: entry.normalized_answer,
          locator_status: evidenceMissing ? "UNAVAILABLE" : "AVAILABLE",
          is_self_reported_only: true,
          notes: evidenceMissing ? ["Source page or verbatim quote unavailable."] : [],
        }}
      />

      {entry.rule_results.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#1C1917]">Deterministic Rules</p>
          <RuleCheckList rules={entry.rule_results} />
        </div>
      )}

      {entry.source_page !== null && (
        <div className="pt-1">
          <Link
            href={`/viewer?documentId=${encodeURIComponent(documentId)}&page=${entry.source_page}`}
            className="text-xs font-semibold text-[#C25934] hover:underline"
          >
            Inspect Page {entry.source_page} in Document Viewer →
          </Link>
        </div>
      )}
    </article>
  );
}
