"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, BarChart3, CheckCircle2, Info, Loader2, ShieldAlert } from "lucide-react";

import { BenchmarkChart } from "@/components/BenchmarkChart";
import { fetchLatestBenchmark } from "@/lib/api";
import type { BenchmarkSummary } from "@/types/audit";

function fmtPct(v: number | null | undefined): string {
  if (v === null || v === undefined) return "N/A";
  return `${(v * 100).toFixed(2)}%`;
}

const METRIC_DEFINITIONS = [
  {
    name: "Silent Error Escape Rate",
    formula: "Incorrect answers marked VERIFIED ÷ All incorrect-answer cases",
    purpose:
      "Primary Track 3 safety metric. Measures how often a wrong extraction slips through without triggering review or abstention.",
  },
  {
    name: "False Acceptance Rate (FAR)",
    formula: "Unverified / unsupported cases marked VERIFIED ÷ Negative cases",
    purpose:
      "Tracks over-trusting plausible model outputs when evidence is missing, conflicting, or unreadable.",
  },
  {
    name: "False Rejection Rate (FRR)",
    formula: "Correct ground-truth cases flagged REVIEW_REQUIRED or ABSTAIN ÷ Positive cases",
    purpose:
      "Measures the human-review overhead introduced by verification checks on clean documents.",
  },
  {
    name: "Correct Abstention Rate",
    formula: "ABSTAIN decisions on insufficient/ambiguous cases ÷ All insufficient/ambiguous cases",
    purpose:
      "Evaluates whether the system refuses to guess when evidence is absent, blurred, or duplicated.",
  },
  {
    name: "Evidence Support & Coverage",
    formula: "Cases with verbatim page-grounded quotes & non-abstained VERIFIED share",
    purpose:
      "Quantifies how much of the document workload is both grounded in source text and safely automated.",
  },
];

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
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="border-b border-[#E4DDD0] pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D95D39]">
          Track 3 Evaluation Suite
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
          Silent Error Challenge Benchmark
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-[#57534E]">
          Reproducible research framework comparing a Patram-only baseline against Patram +
          SatyaCheck verification across 50 synthetic documents (550 labelled field cases) and 10
          controlled mutation categories.
        </p>
      </div>

      <section
        aria-label="Synthetic fixture evaluation disclosure"
        className="flex items-start gap-3 rounded-xl border border-[#E5C98B] bg-[#FEF7E8] p-4 text-xs text-[#A66300]"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-[#1C1917]">
            Synthetic fixture evaluation — not real-model inference.
          </p>
          <p className="leading-relaxed text-[#57534E]">
            The 550-case benchmark currently in this repository runs against deterministic pipeline
            fixtures to validate the evaluation harness and verification rules. It must not be
            interpreted as measured live <code className="text-[#1C1917]">bharatgenai/Patram1.5-7B</code>{" "}
            accuracy until executed on GPU hardware in <code className="text-[#1C1917]">REAL_PATRAM</code>{" "}
            mode.
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D95D39]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Why Silent Errors Matter
          </div>
          <h2 className="mt-2 font-serif text-lg font-semibold text-[#1C1917]">
            Plausible wrong answers are worse than visible failures
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
            Vision-language models can misread a digit, swap a table row, or normalize a unit while
            still emitting confident JSON. Without independent evidence checks, downstream systems
            accept those errors silently.
          </p>
        </div>

        <div className="rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2E7D6B]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Baseline vs. Patram + SatyaCheck
          </div>
          <h2 className="mt-2 font-serif text-lg font-semibold text-[#1C1917]">
            Paired mutation testing on identical inputs
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
            Every benchmark run evaluates the same synthetic documents and controlled mutations
            (incorrect digits, missing values, blurred scans, conflicting dates, arithmetic
            mismatches) under Patram alone versus the full SatyaCheck verification pipeline.
          </p>
        </div>
      </section>

      {loading && (
        <div className="flex items-center gap-2 rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 text-xs text-[#57534E]">
          <Loader2 className="h-4 w-4 animate-spin text-[#D95D39]" aria-hidden="true" />
          Loading latest benchmark summary from backend…
        </div>
      )}

      {!loading && error && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/70 p-5 text-xs text-[#57534E] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#A66300]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#1C1917]">
                Live benchmark metrics unavailable
              </p>
              <p className="mt-0.5">
                {error} Statistical charts appear only when the backend API returns a recorded
                benchmark run.
              </p>
            </div>
          </div>
          <Link
            href="/status"
            className="shrink-0 font-semibold text-[#D95D39] hover:underline"
          >
            Check System Status →
          </Link>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-xs">
              <p className="font-medium text-[#57534E]">Silent Error Escape Rate</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#2E7D6B]">
                {fmtPct(data.satyacheck.overall.silent_error_escape_rate)}
              </p>
              <p className="mt-1 text-[#57534E]">
                Baseline: {fmtPct(data.baseline.overall.silent_error_escape_rate)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-xs">
              <p className="font-medium text-[#57534E]">False Acceptance Rate</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
                {fmtPct(data.satyacheck.overall.false_acceptance_rate)}
              </p>
              <p className="mt-1 text-[#57534E]">
                Baseline: {fmtPct(data.baseline.overall.false_acceptance_rate)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-xs">
              <p className="font-medium text-[#57534E]">Correct Abstention Rate</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#D95D39]">
                {fmtPct(data.satyacheck.overall.correct_abstention_rate)}
              </p>
              <p className="mt-1 text-[#57534E]">
                Baseline: {fmtPct(data.baseline.overall.correct_abstention_rate)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-xs">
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
              Run Mode: <code className="text-[#1C1917]">{data.metadata.run_mode}</code> · Run
              Timestamp: <code className="text-[#1C1917]">{data.metadata.run_timestamp}</code> ·
              Prompt: <code className="text-[#1C1917]">{data.metadata.prompt_version}</code> ·
              Dataset: <code className="text-[#1C1917]">v{data.metadata.dataset_version}</code>
            </p>
          </div>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#D95D39]" aria-hidden="true" />
          <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
            Evaluation Metric Definitions
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {METRIC_DEFINITIONS.map((metric) => (
            <article
              key={metric.name}
              className="rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-4 text-xs shadow-xs"
            >
              <h3 className="font-semibold text-[#1C1917]">{metric.name}</h3>
              <p className="mt-1 rounded bg-[#FAF8F4] px-2 py-1 font-mono text-[11px] text-[#57534E]">
                {metric.formula}
              </p>
              <p className="mt-2 leading-relaxed text-[#57534E]">{metric.purpose}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
