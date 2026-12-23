import React from "react";
import { FieldResultCard } from "@/components/FieldResultCard";
import { RuleCheckList } from "@/components/RuleCheckList";
import type { VerifyResponse } from "@/types/audit";

export function AuditReport({ report }: { report: VerifyResponse }) {
  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-800 bg-slate-900/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Verification Audit Report
            </p>
            <h2 className="mt-1 text-lg font-semibold text-slate-50">
              Document Trust Status: {report.overall_decision}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Verification ID: <code>{report.verification_id}</code> · Model:{" "}
              <code>{report.processing_metadata.model_id}</code> ·{" "}
              {report.processing_metadata.latency_ms} ms
            </p>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <div className="rounded-md border border-emerald-800/60 bg-emerald-950/40 px-3 py-2 text-emerald-300">
              VERIFIED: <strong>{report.summary_counts.verified}</strong>
            </div>
            <div className="rounded-md border border-amber-800/60 bg-amber-950/40 px-3 py-2 text-amber-300">
              REVIEW_REQUIRED: <strong>{report.summary_counts.review_required}</strong>
            </div>
            <div className="rounded-md border border-red-800/60 bg-red-950/40 px-3 py-2 text-red-300">
              ABSTAIN: <strong>{report.summary_counts.abstain}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-100">
          Field-by-Field Verification ({report.field_results.length})
        </h3>
        <div className="space-y-3">
          {report.field_results.map((entry) => (
            <FieldResultCard
              key={entry.field_name}
              entry={entry}
              documentId={report.document_id}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <h3 className="text-sm font-semibold text-slate-100">
          Document-Level Deterministic Rules
        </h3>
        <RuleCheckList rules={report.rule_evaluations} />
      </section>
    </div>
  );
}
