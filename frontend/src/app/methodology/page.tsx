import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, FileCheck2, ShieldAlert } from "lucide-react";

const PIPELINE_STAGES = [
  {
    step: "01",
    title: "Document Ingestion",
    detail:
      "Validates MIME types and file signatures, enforces size and page limits, and rejects malformed or password-protected PDFs before inference.",
  },
  {
    step: "02",
    title: "Document Extraction & Rendering",
    detail:
      "Renders PDF pages to bounded-resolution images via PyMuPDF, preserving original page numbers and SHA-256 page hashes outside public web paths.",
  },
  {
    step: "03",
    title: "Patram-Based Question Answering",
    detail:
      "Queries bharatgenai/Patram1.5-7B with strict JSON prompts that distinguish printed values from normalized values and permit explicit abstention.",
  },
  {
    step: "04",
    title: "Evidence Retrieval",
    detail:
      "Binds each extracted field to its reported source page and verbatim evidence quote without fabricating missing citations or bounding coordinates.",
  },
  {
    step: "05",
    title: "Claim-Level Verification",
    detail:
      "Cross-checks whether the cited page exists, whether a quote was returned, and runs targeted visual rechecks on high-risk fields.",
  },
  {
    step: "06",
    title: "Deterministic Validation",
    detail:
      "Runs explicit arithmetic, calendar date, required-field, and unit checks only when all preconditions hold—never assuming tax rates or zero discounts.",
  },
  {
    step: "07",
    title: "Decision Policy",
    detail:
      "Classifies every field into VERIFIED, REVIEW_REQUIRED, or ABSTAIN based on evidence sufficiency, consistency checks, and rule outcomes.",
  },
  {
    step: "08",
    title: "Auditable Reporting",
    detail:
      "Preserves raw model outputs, targeted recheck results, deterministic rule evaluations, and human-readable decision explanations per field.",
  },
];

export default function MethodologyPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6">
      <header className="border-b border-[#E4DDD0] pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D95D39]">
          Architecture &amp; Verification Policy
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
          Verification Methodology &amp; Limitations
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#57534E]">
          How SatyaCheck enforces Track 3 (&ldquo;Zero Silent Errors&rdquo;) around BharatGen
          Patram 1.5 without fabricating confidence scores, page references, or ground truth.
        </p>
      </header>

      <section aria-label="Verification architecture workflow" className="rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DDD0] pb-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Eight-Stage Verification Pipeline
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              Every answer must survive evidence binding, targeted rechecks, and deterministic rules.
            </p>
          </div>
          <svg
            width="168"
            height="36"
            viewBox="0 0 168 36"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="1" y="6" width="32" height="24" rx="4" fill="#FAF8F4" stroke="#E4DDD0" />
            <line x1="8" y1="14" x2="25" y2="14" stroke="#D95D39" strokeWidth="2" strokeLinecap="round" />
            <line x1="8" y1="20" x2="21" y2="20" stroke="#78716C" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M39 18H55" stroke="#D95D39" strokeWidth="1.5" strokeLinecap="round" />
            <rect x="61" y="6" width="44" height="24" rx="4" fill="#F3EFE6" stroke="#D6CEC0" />
            <text x="83" y="21" textAnchor="middle" fill="#1C1917" fontSize="9" fontWeight="600">
              PATRAM
            </text>
            <path d="M111 18H127" stroke="#2E7D6B" strokeWidth="1.5" strokeLinecap="round" />
            <rect x="133" y="6" width="34" height="24" rx="4" fill="#EAF4F0" stroke="#B7DDD0" />
            <path d="M144 18L148 22L156 14" stroke="#2E7D6B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {PIPELINE_STAGES.map((stage) => (
            <article
              key={stage.step}
              className="rounded-lg border border-[#E4DDD0] bg-[#FAF8F4]/70 p-4"
            >
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#F3EFE6] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#D95D39]">
                  {stage.step}
                </span>
                <h3 className="text-sm font-semibold text-[#1C1917]">{stage.title}</h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">{stage.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
          Three-State Decision Policy
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-xl border border-[#B7DDD0] bg-[#EAF4F0]/60 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2E7D6B]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              VERIFIED
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
              Assigned only when page-grounded evidence is present, targeted recheck agrees, and
              no deterministic validation rule fails.
            </p>
          </article>

          <article className="rounded-xl border border-[#E5C98B] bg-[#FEF7E8]/70 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A66300]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              REVIEW_REQUIRED
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
              Assigned when a targeted recheck disagrees, arithmetic or date rules fail, or an
              unsupported value transformation is detected.
            </p>
          </article>

          <article className="rounded-xl border border-[#E8B8B8] bg-[#FDF0F0]/70 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B33A3A]">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              ABSTAIN
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
              Assigned whenever source evidence is absent, unreadable, conflicting, or ambiguous—so
              SatyaCheck refuses to guess.
            </p>
          </article>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A66300]">
          <FileCheck2 className="h-4 w-4" aria-hidden="true" />
          Honesty &amp; Explicit Limitations
        </div>
        <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
          What SatyaCheck Does Not Claim
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-[#57534E]">
          <li>
            <strong className="text-[#1C1917]">Consistency check ≠ independent ground truth:</strong>{" "}
            A targeted recheck sends a second, narrowly scoped question to Patram 1.5 on the same
            page image. It detects model instability, not correlated vision errors.
          </li>
          <li>
            <strong className="text-[#1C1917]">No fabricated bounding boxes:</strong> Coordinate
            overlays appear only when the model or a genuine locator returns valid coordinates;
            otherwise SatyaCheck surfaces the page number and verbatim quote.
          </li>
          <li>
            <strong className="text-[#1C1917]">Ephemeral MVP storage:</strong> Temporary uploaded
            documents and rendered page images live in local backend storage outside{" "}
            <code>public/</code> and do not persist across server restarts.
          </li>
          <li>
            <strong className="text-[#1C1917]">Fixture vs. real-model benchmarks:</strong> Synthetic
            fixture runs validate pipeline logic only and are never reported as real Patram 1.5
            performance.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/70 p-6 text-xs text-[#57534E] sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="font-serif text-base font-semibold text-[#1C1917]">
            Primary Specifications &amp; Model Card
          </h2>
          <p>
            Inspect{" "}
            <a
              href="https://huggingface.co/bharatgenai/Patram1.5-7B"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#D95D39] hover:underline"
            >
              bharatgenai/Patram1.5-7B
            </a>{" "}
            or review <code>docs/VERIFICATION_POLICY.md</code> and{" "}
            <code>docs/EVALUATION_PLAN.md</code>.
          </p>
        </div>
        <Link
          href="/workspace"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#D95D39] px-4 py-2 font-semibold text-white transition-colors hover:bg-[#B84726]"
        >
          Open Workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
