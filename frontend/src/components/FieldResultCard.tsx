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
    <article className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">{entry.field_name}</h3>
          <p className="mt-0.5 text-xs text-slate-400">{entry.explanation}</p>
        </div>
        <DecisionBadge decision={entry.decision} />
      </div>

      <div className="grid gap-3 text-xs sm:grid-cols-3">
        <div className="rounded border border-slate-800 bg-slate-950/60 p-2.5">
          <p className="text-[11px] text-slate-400">Original Patram Answer</p>
          <p className="mt-1 font-mono text-slate-100">
            {entry.original_answer !== null
              ? String(entry.original_answer)
              : "null (Abstained)"}
          </p>
        </div>
        <div className="rounded border border-slate-800 bg-slate-950/60 p-2.5">
          <p className="text-[11px] text-slate-400">Normalized Value</p>
          <p className="mt-1 font-mono text-slate-100">
            {entry.normalized_answer !== null ? String(entry.normalized_answer) : "N/A"}
          </p>
        </div>
        <div className="rounded border border-slate-800 bg-slate-950/60 p-2.5">
          <p className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <RefreshCw className="h-3 w-3" aria-hidden="true" /> Targeted Recheck
          </p>
          <p className="mt-1 font-mono text-slate-100">
            {entry.targeted_recheck.executed
              ? `${entry.targeted_recheck.recheck_value ?? "null"} (${
                  entry.targeted_recheck.agrees_with_primary ? "Agrees" : "Disagrees"
                })`
              : "Not executed"}
          </p>
          {entry.targeted_recheck.executed && (
            <p className="mt-0.5 text-[10px] text-slate-400">Same-model consistency check</p>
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
          <p className="text-xs font-medium text-slate-300">Deterministic Rules</p>
          <RuleCheckList rules={entry.rule_results} />
        </div>
      )}

      {entry.source_page !== null && (
        <div className="pt-1">
          <Link
            href={`/viewer?documentId=${encodeURIComponent(documentId)}&page=${entry.source_page}`}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300 focus:outline-none focus:underline"
          >
            Inspect Page {entry.source_page} in Document Viewer →
          </Link>
        </div>
      )}
    </article>
  );
}
