import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="space-y-4 rounded-2xl border border-[#E4DDD0] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D95D39]">404</p>
        <h1 className="font-serif text-2xl font-semibold text-[#1C1917]">Page not found</h1>
        <p className="text-xs text-[#57534E]">
          The requested SatyaCheck route does not exist or the temporary document session expired.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/"
            className="rounded-lg bg-[#D95D39] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BE4B2A]"
          >
            Overview
          </Link>
          <Link
            href="/workspace"
            className="rounded-lg border border-[#D6CEC0] bg-[#FAF8F4] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6]"
          >
            Open Workspace
          </Link>
        </div>
      </div>
    </main>
  );
}
