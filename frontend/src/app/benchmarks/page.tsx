"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

import { BenchmarkChart } from "@/components/BenchmarkChart";
import { fetchLatestBenchmark } from "@/lib/api";
import type { BenchmarkSummary } from "@/types/audit";

function fmtPct(v: number | null | undefined): string {
  if (v === null || v === undefined) return "N/A";
  return `${(v * 100).toFixed(2)}%`;
}

export default function BenchmarksPage() {
  const [data, setData] = useState<BenchmarkSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLatestBenchmark()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load benchmarks"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div className="border-b border-[#E4DDD0] pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C25934]">
          Evaluation Suite
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
          Silent Error Challenge Benchmark
        </h1>
        <p className="mt-1 text-xs text-[#57534E]">
          Reproducible comparison of Patram 1.5 alone vs. Patram 1.5 + SatyaCheck across 10
          failure-mode categories.
        </p>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#57534E]">
          <Loader2 className="h-4 w-4 animate-spin text-[#C25934]" /> Loading benchmark results…
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EED19A] bg-[#FEF7E8] p-4 text-xs text-[#B4690E]"
        >
          {error}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {data.metadata.run_mode !== "REAL_PATRAM" && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#EED19A] bg-[#FEF7E8] p-4 text-xs text-[#B4690E]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Test Mode Notice: {data.metadata.run_mode}</p>
                <p className="mt-0.5">
                  These metrics were generated using deterministic pipeline fixtures, NOT real{" "}
                  <code>bharatgenai/Patram1.5-7B</code> inference.
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-sm">
              <p className="font-medium text-[#57534E]">Silent Error Escape Rate</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#2F6F4E]">
                {fmtPct(data.satyacheck.overall.silent_error_escape_rate)}
              </p>
              <p className="mt-1 text-[#57534E]">
                Baseline: {fmtPct(data.baseline.overall.silent_error_escape_rate)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-sm">
              <p className="font-medium text-[#57534E]">False Acceptance Rate</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
                {fmtPct(data.satyacheck.overall.false_acceptance_rate)}
              </p>
              <p className="mt-1 text-[#57534E]">
                Baseline: {fmtPct(data.baseline.overall.false_acceptance_rate)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-sm">
              <p className="font-medium text-[#57534E]">Correct Abstention Rate</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#C25934]">
                {fmtPct(data.satyacheck.overall.correct_abstention_rate)}
              </p>
              <p className="mt-1 text-[#57534E]">
                Baseline: {fmtPct(data.baseline.overall.correct_abstention_rate)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-sm">
              <p className="font-medium text-[#57534E]">Coverage</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
                {fmtPct(data.satyacheck.overall.coverage)}
              </p>
              <p className="mt-1 text-[#57534E]">
                {data.metadata.total_documents} docs · {data.metadata.total_cases} cases
              </p>
            </div>
          </div>

          <BenchmarkChart
            baselineByCat={data.baseline.per_category}
            satyacheckByCat={data.satyacheck.per_category}
          />

          <div className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/70 p-4 text-xs text-[#57534E]">
            <p>
              Run Timestamp: <code className="text-[#1C1917]">{data.metadata.run_timestamp}</code>{" "}
              · Prompt: <code className="text-[#1C1917]">{data.metadata.prompt_version}</code> ·
              Dataset: <code className="text-[#1C1917]">v{data.metadata.dataset_version}</code>
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
