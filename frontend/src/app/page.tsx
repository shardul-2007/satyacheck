import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  Layers,
  Scale,
  ShieldCheck,
} from "lucide-react";

import { DecisionBadge } from "@/components/DecisionBadge";
import {
  HeroDocumentCluster,
  MiniInvoiceIllustration,
  MiniReportIllustration,
  MiniScanIllustration,
} from "@/components/DocumentIllustrations";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6">
      {/* 1. Hero Section */}
      <section className="reveal-fade border-b border-[#E4DDD0] py-14 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E4DDD0] bg-[#F3EFE6] px-3.5 py-1 text-xs font-medium text-[#57534E]">
              <span className="h-2 w-2 rounded-full bg-[#C25934]" aria-hidden="true" />
              BharatGen Patram Innovision 2026 · Track 3: Zero Silent Errors
            </div>

            <h1 className="font-serif text-4xl font-semibold leading-[1.12] tracking-tight text-[#1C1917] sm:text-5xl">
              The Trust Layer for AI Document Intelligence.
            </h1>

            <p className="max-w-xl text-base font-medium text-[#C25934]">
              Trust every answer. Verify every claim. Abstain when uncertain.
            </p>

            <p className="max-w-2xl text-sm leading-relaxed text-[#57534E] sm:text-base">
              Vision-language models can read complex invoices, forms, and mixed-script scans
              without traditional OCR. Yet a single misread digit or guessed field becomes a{" "}
              <strong className="font-semibold text-[#1C1917]">silent error</strong>. SatyaCheck
              wraps <code className="rounded bg-[#F3EFE6] px-1.5 py-0.5 text-xs">Patram 1.5</code>{" "}
              with evidence grounding, targeted rechecks, deterministic math rules, and strict
              abstention.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/workspace"
                className="inline-flex items-center gap-2 rounded-lg bg-[#C25934] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#A84927] active:scale-[0.98]"
              >
                Verify a Document <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-lg border border-[#D6CEC0] bg-white px-5 py-3 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE6]"
              >
                How SatyaCheck Works
              </a>
              <Link
                href="/methodology"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#57534E] hover:text-[#C25934]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" /> Methodology
              </Link>
            </div>

            {/* Compact Document & Book Visuals */}
            <div className="pt-2">
              <HeroDocumentCluster />
            </div>
          </div>

          {/* Realistic Product Preview Card (Illustrative Schema Walkthrough) */}
          <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E4DDD0] pb-3">
              <div className="flex items-center gap-2.5">
                <MiniInvoiceIllustration className="h-9 w-8" />
                <div>
                  <p className="text-xs font-semibold text-[#1C1917]">
                    Illustrative Verification Preview
                  </p>
                  <p className="text-[11px] text-[#57534E]">
                    Synthetic Invoice · Schema Walkthrough
                  </p>
                </div>
              </div>
              <span className="rounded-md bg-[#F3EFE6] px-2 py-0.5 font-mono text-[10px] text-[#57534E]">
                Page 1 of 1
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-[#B8D7C4] bg-[#EEF6F1]/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#1C1917]">
                    invoice_number
                  </span>
                  <DecisionBadge decision="VERIFIED" />
                </div>
                <p className="mt-1.5 text-xs text-[#57534E]">
                  Value: <code className="font-semibold text-[#1C1917]">INV-SYN-2026-001</code> ·
                  Quote matched on Page 1 · Recheck agreed
                </p>
              </div>

              <div className="rounded-xl border border-[#EED19A] bg-[#FEF7E8]/80 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#1C1917]">
                    grand_total
                  </span>
                  <DecisionBadge decision="REVIEW_REQUIRED" />
                </div>
                <p className="mt-1.5 text-xs text-[#57534E]">
                  Rule <code className="text-[#1C1917]">R002_TOTAL_EQUATION</code> failed: subtotal
                  + tax (1180.00) ≠ printed total (1255.00)
                </p>
              </div>

              <div className="rounded-xl border border-[#E8B8B8] bg-[#FDF0F0]/80 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#1C1917]">
                    tax_amount
                  </span>
                  <DecisionBadge decision="ABSTAIN" />
                </div>
                <p className="mt-1.5 text-xs text-[#57534E]">
                  Evidence unavailable: region blurred / illegible. System refused to guess.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. How SatyaCheck Works */}
      <section id="how-it-works" className="border-b border-[#E4DDD0] py-16">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C25934]">
            Verification Workflow
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
            How SatyaCheck eliminates silent errors
          </h2>
          <p className="text-sm leading-relaxed text-[#57534E]">
            Every answer produced by Patram 1.5 is treated as an unverified candidate until
            independent checks confirm it.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Safe Page Ingestion",
              desc: "PDFs and images are validated by magic bytes, rendered to bounded PNGs outside public/, and hashed with SHA-256.",
              icon: <MiniInvoiceIllustration className="h-9 w-8" />,
            },
            {
              step: "02",
              title: "Patram 1.5 Extraction",
              desc: "bharatgenai/Patram1.5-7B reads actual page images with strict JSON prompts forbidding guessing.",
              icon: <MiniScanIllustration className="h-9 w-8" />,
            },
            {
              step: "03",
              title: "Evidence & Recheck",
              desc: "Quotes and source pages are checked; high-risk fields trigger a second scoped consistency read.",
              icon: <MiniReportIllustration className="h-9 w-8" />,
            },
            {
              step: "04",
              title: "Deterministic Rules & Verdict",
              desc: "Precondition-guarded arithmetic, date, and unit rules assign VERIFIED, REVIEW_REQUIRED, or ABSTAIN.",
              icon: <ShieldCheck className="h-8 w-8 text-[#2F6F4E]" aria-hidden="true" />,
            },
          ].map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between rounded-2xl border border-[#E4DDD0] bg-white p-5 transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#C25934]">
                    STEP {item.step}
                  </span>
                  {item.icon}
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#1C1917]">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#57534E]">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Three Decision Outcomes */}
      <section id="outcomes" className="border-b border-[#E4DDD0] py-16">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C25934]">
            Decision Policy
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
            Three explicit, auditable outcomes
          </h2>
          <p className="text-sm text-[#57534E]">
            SatyaCheck never fabricates a numeric confidence percentage as proof.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <div className="space-y-3 rounded-2xl border border-[#B8D7C4] bg-[#EEF6F1]/60 p-6">
            <DecisionBadge decision="VERIFIED" />
            <h3 className="text-base font-semibold text-[#1C1917]">Safe for Automation</h3>
            <p className="text-xs leading-relaxed text-[#57534E]">
              Assigned only when a valid source page and verbatim quote support the answer,
              targeted consistency rechecks agree, and all applicable deterministic rules pass.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#EED19A] bg-[#FEF7E8]/70 p-6">
            <DecisionBadge decision="REVIEW_REQUIRED" />
            <h3 className="text-base font-semibold text-[#1C1917]">Targeted Human Review</h3>
            <p className="text-xs leading-relaxed text-[#57534E]">
              Assigned when a deterministic rule fails, a targeted recheck disagrees with primary
              extraction, or an unsupported numeric transformation is detected.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E8B8B8] bg-[#FDF0F0]/70 p-6">
            <DecisionBadge decision="ABSTAIN" />
            <h3 className="text-base font-semibold text-[#1C1917]">Refusal to Guess</h3>
            <p className="text-xs leading-relaxed text-[#57534E]">
              Assigned when the source page is unreadable, evidence is missing, or the document
              contains ambiguous duplicate labels.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Capabilities & Architecture */}
      <section id="architecture" className="border-b border-[#E4DDD0] py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C25934]">
              Product Capabilities
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
              Built for evidence, not guesswork
            </h2>
            <ul className="space-y-3 pt-2 text-sm text-[#57534E]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6F4E]" />
                <span>
                  <strong className="text-[#1C1917]">No Fabricated Locators:</strong> Bounding
                  boxes appear only when genuinely returned; otherwise page numbers and verbatim
                  quotes are shown.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#C25934]" />
                <span>
                  <strong className="text-[#1C1917]">Precondition-Guarded Rules:</strong> Never
                  assumes a tax rate or assumes a missing discount is zero.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#1C1917]" />
                <span>
                  <strong className="text-[#1C1917]">Provider Abstraction:</strong> Supports local{" "}
                  <code>Transformers</code> (<code>bharatgenai/Patram1.5-7B</code>) and
                  OpenAI-compatible <code>vLLM</code>, with honest unavailability states.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6F4E]" />
                <span>
                  <strong className="text-[#1C1917]">Silent Error Challenge:</strong> 50 synthetic
                  documents &amp; 550 evaluation cases across 10 controlled failure categories.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E4DDD0] bg-[#F3EFE6]/70 p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
              System Architecture
            </p>
            <div className="mt-4 space-y-3 font-mono text-xs text-[#1C1917]">
              <div className="rounded-lg border border-[#E4DDD0] bg-white p-3">
                1. Next.js App Router UI → Direct Upload to FastAPI <code>/api/v1</code>
              </div>
              <div className="rounded-lg border border-[#E4DDD0] bg-white p-3">
                2. PyMuPDF + Pillow → Page PNGs + Readability Metrics + SHA-256
              </div>
              <div className="rounded-lg border border-[#E4DDD0] bg-white p-3">
                3. PatramClient → Primary Extraction + Scoped High-Risk Recheck
              </div>
              <div className="rounded-lg border border-[#E4DDD0] bg-white p-3">
                4. Verification Engine → Evidence + Rules + Decision + AuditReport
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium">
              <Link href="/benchmarks" className="text-[#C25934] hover:underline">
                Explore Benchmark Suite →
              </Link>
              <Link href="/status" className="text-[#57534E] hover:text-[#1C1917]">
                Check System Status →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Final CTA */}
      <section className="py-16">
        <div className="rounded-2xl border border-[#E4DDD0] bg-[#F3EFE6] px-6 py-10 text-center sm:px-12">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
            Inspect every extraction with grounded evidence.
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#57534E]">
            Upload a synthetic or permitted public document in the Workspace, or explore the
            verification methodology and benchmark design.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2 rounded-lg bg-[#C25934] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#A84927]"
            >
              Open Workspace <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/methodology"
              className="inline-flex items-center gap-2 rounded-lg border border-[#D6CEC0] bg-white px-5 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#FAF7F2]"
            >
              Read Methodology
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
