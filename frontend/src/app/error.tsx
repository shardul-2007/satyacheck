"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="space-y-4 rounded-2xl border border-[#E8B8B8] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B33A3A]">
          Application Error
        </p>
        <h1 className="font-serif text-2xl font-semibold text-[#1C1917]">
          Something went wrong in SatyaCheck
        </h1>
        <p className="text-xs leading-relaxed text-[#57534E]">
          {error.message || "An unexpected client error occurred."}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-[#D95D39] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BE4B2A]"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-lg border border-[#D6CEC0] bg-[#FAF8F4] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6]"
          >
            Return to Overview
          </Link>
        </div>
      </div>
    </main>
  );
}
