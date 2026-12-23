import Link from "next/link";
import { ArrowRight, BookOpen, ExternalLink, ShieldCheck } from "lucide-react";

import { DecisionBadge } from "@/components/DecisionBadge";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6">
      <section className="space-y-5 border-b border-slate-800 pb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
          BharatGen Patram Innovision Hackathon 2026 · Track 3: Zero Silent Errors
        </p>
        <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
          SatyaCheck — The Trust Layer for Patram 1.5
        </h1>
        <p className="max-w-2xl text-base text-slate-300">
          Trust every answer. Verify every claim. Abstain when uncertain.
        </p>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          Vision-language models can read complex documents without traditional OCR, yet a single
          unflagged digit error or guessed field becomes a silent downstream failure. SatyaCheck
          wraps <code className="text-slate-200">bharatgenai/Patram1.5-7B</code> with evidence
          grounding, targeted consistency rechecks, deterministic validation rules, and strict
          abstention.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            Verify a Document <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/methodology"
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" /> Verification Methodology
          </Link>
          <Link
            href="/benchmarks"
            className="inline-flex items-center gap-2 rounded-md border border-slate-800 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            View Benchmarks
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-100">How SatyaCheck Works</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
            <p className="text-xs font-semibold text-indigo-400">01 · Page-Grounded Extraction</p>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-100">
              Patram 1.5 Reads Page Images
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              PDFs and images are validated, rendered to bounded PNGs outside public/, and sent to{" "}
              <code>bharatgenai/Patram1.5-7B</code> with strict no-guessing JSON prompts.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
            <p className="text-xs font-semibold text-indigo-400">02 · Multi-Signal Verification</p>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-100">
              Evidence, Rechecks & Rules
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Every field undergoes quote/page validation, targeted consistency rechecks for
              high-risk fields, and precondition-guarded deterministic math & date rules.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
            <p className="text-xs font-semibold text-indigo-400">03 · Zero Silent Errors</p>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-100">
              Explicit Decisions & Audit Trail
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Model outputs remain strictly separated from verification verdicts, with full
              provenance preserved for human review.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-100">Three Explicit Decision Outcomes</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-5">
            <DecisionBadge decision="VERIFIED" />
            <p className="text-xs leading-relaxed text-slate-300">
              Evidence quote supports the answer, high-risk consistency checks agree, and no
              deterministic rule conflicts exist.
            </p>
          </div>
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-5">
            <DecisionBadge decision="REVIEW_REQUIRED" />
            <p className="text-xs leading-relaxed text-slate-300">
              Discrepancy, recheck disagreement, unsupported normalization, or deterministic rule
              failure detected.
            </p>
          </div>
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-5">
            <DecisionBadge decision="ABSTAIN" />
            <p className="text-xs leading-relaxed text-slate-300">
              Evidence is missing, unreadable, blurred, or ambiguous. SatyaCheck refuses to emit an
              ungrounded value.
            </p>
          </div>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-indigo-400" aria-hidden="true" />
          <span>
            Built around{" "}
            <a
              href="https://huggingface.co/bharatgenai/Patram1.5-7B"
              target="_blank"
              rel="noreferrer"
              className="text-indigo-400 hover:underline"
            >
              BharatGen Patram 1.5 (bharatgenai/Patram1.5-7B)
            </a>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/status" className="hover:text-slate-200">
            System Status
          </Link>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-slate-200"
          >
            GitHub Repository <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </footer>
    </main>
  );
}
