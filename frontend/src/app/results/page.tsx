import Link from "next/link";

export default function ResultsIndexPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">Verification Results</h1>
      <p className="text-sm text-[#57534E]">
        Select or run a document verification in the Workspace to view its field-by-field audit
        report.
      </p>
      <Link
        href="/workspace"
        className="inline-block rounded-lg bg-[#C25934] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#A84927]"
      >
        Go to Workspace
      </Link>
    </main>
  );
}
