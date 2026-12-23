"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { AuditReport } from "@/components/AuditReport";
import { fetchVerification } from "@/lib/api";
import type { VerifyResponse } from "@/types/audit";

export default function VerificationResultDetailPage() {
  const params = useParams<{ auditId: string }>();
  const verificationId = params?.auditId ?? "";

  const [report, setReport] = useState<VerifyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!verificationId) return;
    fetchVerification(verificationId)
      .then(setReport)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load verification report")
      )
      .finally(() => setLoading(false));
  }, [verificationId]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DDD0] pb-4">
        <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">Verification Results</h1>
        <Link href="/workspace" className="text-xs font-semibold text-[#C25934] hover:underline">
          ← Back to Workspace
        </Link>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#57534E]">
          <Loader2 className="h-4 w-4 animate-spin text-[#C25934]" /> Loading verification
          report…
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#E8B8B8] bg-[#FDF0F0] p-4 text-xs text-[#B33A3A]"
        >
          {error}
        </div>
      )}

      {report && <AuditReport report={report} />}
    </main>
  );
}
