import React from "react";
import { FieldResultCard } from "@/components/FieldResultCard";
import { RuleCheckList } from "@/components/RuleCheckList";
import type { VerifyResponse } from "@/types/audit";

export function AuditReport({ report }: { report: VerifyResponse }) {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#E4DDD0] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C25934]">
              Verification Audit Report
            </p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-[#1C1917]">
              Document Trust Status: {report.overall_decision}
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Verification ID: <code className="text-[#1C1917]">{report.verification_id}</code> ·
              Model: <code className="text-[#1C1917]">{report.processing_metadata.model_id}</code>{" "}
              · {report.processing_metadata.latency_ms} ms
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 text-xs">
            <div className="rounded-lg border border-[#B8D7C4] bg-[#EEF6F1] px-3 py-2 text-[#2F6F4E]">
              VERIFIED: <strong>{report.summary_counts.verified}</strong>
            </div>
            <div className="rounded-lg border border-[#EED19A] bg-[#FEF7E8] px-3 py-2 text-[#B4690E]">
              REVIEW_REQUIRED: <strong>{report.summary_counts.review_required}</strong>
            </div>
            <div className="rounded-lg border border-[#E8B8B8] bg-[#FDF0F0] px-3 py-2 text-[#B33A3A]">
              ABSTAIN: <strong>{report.summary_counts.abstain}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-serif text-base font-semibold text-[#1C1917]">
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

      <section className="space-y-3 rounded-xl border border-[#E4DDD0] bg-white p-5 shadow-sm">
        <h3 className="font-serif text-base font-semibold text-[#1C1917]">
          Document-Level Deterministic Rules
        </h3>
        <RuleCheckList rules={report.rule_evaluations} />
      </section>
    </div>
  );
}
