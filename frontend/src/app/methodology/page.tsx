export default function MethodologyPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <header className="border-b border-[#E4DDD0] pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C25934]">
          Architecture &amp; Policy
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
          Verification Methodology &amp; Limitations
        </h1>
        <p className="mt-2 text-sm text-[#57534E]">
          How SatyaCheck enforces Track 3 (&ldquo;Zero Silent Errors&rdquo;) around BharatGen
          Patram 1.5 without fabricating confidence or proof.
        </p>
      </header>

      <section className="space-y-3 rounded-xl border border-[#E4DDD0] bg-white p-6 shadow-sm">
        <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
          1. Multi-Signal Architecture
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-[#57534E]">
          <li>
            <strong className="text-[#1C1917]">Evidence Validation:</strong> Verifies source page
            existence, quote presence, and quote-to-answer consistency without inventing page
            numbers or bounding boxes.
          </li>
          <li>
            <strong className="text-[#1C1917]">Targeted Recheck:</strong> Re-queries high-risk
            fields with a neutral, narrowly scoped prompt on the original page image. Explicitly
            labeled as a <em>same-model consistency check</em>, not statistically independent
            ground truth.
          </li>
          <li>
            <strong className="text-[#1C1917]">Deterministic Rule Engine:</strong> Evaluates
            arithmetic, calendar date, amount-in-words, required-field, and unit-conversion checks
            only when explicit preconditions are satisfied (never assuming tax rates or zero
            discounts).
          </li>
          <li>
            <strong className="text-[#1C1917]">Abstention Policy:</strong> Assigns{" "}
            <code>ABSTAIN</code> whenever evidence is missing, unreadable, or ambiguous, and{" "}
            <code>REVIEW_REQUIRED</code> on any conflict.
          </li>
        </ul>
      </section>

      <section className="space-y-3 rounded-xl border border-[#E4DDD0] bg-white p-6 shadow-sm">
        <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
          2. Explicit Limitations
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-[#57534E]">
          <li>
            Same-model rechecks detect instability but cannot guarantee against correlated model
            errors without external ground truth or deterministic rules.
          </li>
          <li>
            MVP temporary document storage is local and in-memory; it is not durable across server
            restarts.
          </li>
          <li>
            Fixture-mode benchmark runs validate pipeline logic only and are never counted as real
            Patram 1.5 performance.
          </li>
        </ul>
      </section>

      <section className="space-y-2 rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/70 p-5 text-xs text-[#57534E]">
        <h2 className="font-serif text-base font-semibold text-[#1C1917]">3. References</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <a
              href="https://huggingface.co/bharatgenai/Patram1.5-7B"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#C25934] hover:underline"
            >
              Official Model Card: bharatgenai/Patram1.5-7B
            </a>
          </li>
          <li>
            Evaluation Plan: <code>docs/EVALUATION_PLAN.md</code>
          </li>
          <li>
            Verification Policy: <code>docs/VERIFICATION_POLICY.md</code>
          </li>
        </ul>
      </section>
    </main>
  );
}
