import Link from "next/link";

export default function ResultsIndexPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold text-slate-50">Verification Results</h1>
      <p className="text-sm text-slate-400">
        Select or run a document verification in the Workspace to view its field-by-field audit
        report.
      </p>
      <Link
        href="/workspace"
        className="inline-block rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
      >
        Go to Workspace
      </Link>
    </main>
  );
}
