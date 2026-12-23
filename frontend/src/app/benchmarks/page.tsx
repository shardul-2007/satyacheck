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
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">
          Silent Error Challenge Benchmark
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Reproducible comparison of Patram 1.5 alone vs. Patram 1.5 + SatyaCheck across 10
          failure-mode categories.
        </p>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" /> Loading benchmark results…
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-amber-800/70 bg-amber-950/30 p-4 text-xs text-amber-200"
        >
          {error}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {data.metadata.run_mode !== "REAL_PATRAM" && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-700/70 bg-amber-950/40 p-3.5 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold">
                  Test Mode Notice: {data.metadata.run_mode}
                </p>
                <p className="mt-0.5">
                  These metrics were generated using deterministic pipeline fixtures, NOT real{" "}
                  <code>bharatgenai/Patram1.5-7B</code> inference.
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 text-xs">
              <p className="text-slate-400">Silent Error Escape Rate</p>
              <p className="mt-1 text-xl font-semibold text-emerald-300">
                {fmtPct(data.satyacheck.overall.silent_error_escape_rate)}
              </p>
              <p className="mt-1 text-slate-400">
                Baseline: {fmtPct(data.baseline.overall.silent_error_escape_rate)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 text-xs">
              <p className="text-slate-400">False Acceptance Rate</p>
              <p className="mt-1 text-xl font-semibold text-slate-100">
                {fmtPct(data.satyacheck.overall.false_acceptance_rate)}
              </p>
              <p className="mt-1 text-slate-400">
                Baseline: {fmtPct(data.baseline.overall.false_acceptance_rate)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 text-xs">
              <p className="text-slate-400">Correct Abstention Rate</p>
              <p className="mt-1 text-xl font-semibold text-indigo-300">
                {fmtPct(data.satyacheck.overall.correct_abstention_rate)}
              </p>
              <p className="mt-1 text-slate-400">
                Baseline: {fmtPct(data.baseline.overall.correct_abstention_rate)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 text-xs">
              <p className="text-slate-400">Coverage</p>
              <p className="mt-1 text-xl font-semibold text-slate-100">
                {fmtPct(data.satyacheck.overall.coverage)}
              </p>
              <p className="mt-1 text-slate-400">
                {data.metadata.total_documents} docs · {data.metadata.total_cases} cases
              </p>
            </div>
          </div>

          <BenchmarkChart
            baselineByCat={data.baseline.per_category}
            satyacheckByCat={data.satyacheck.per_category}
          />

          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400">
            <p>
              Run Timestamp: <code className="text-slate-200">{data.metadata.run_timestamp}</code>{" "}
              · Prompt: <code className="text-slate-200">{data.metadata.prompt_version}</code> ·
              Dataset: <code className="text-slate-200">v{data.metadata.dataset_version}</code>
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
