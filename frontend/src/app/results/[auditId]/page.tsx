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
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-50">Verification Results</h1>
        <Link href="/workspace" className="text-xs font-medium text-indigo-400 hover:underline">
          ← Back to Workspace
        </Link>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" /> Loading verification
          report…
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-800/70 bg-red-950/40 p-4 text-xs text-red-200"
        >
          {error}
        </div>
      )}

      {report && <AuditReport report={report} />}
    </main>
  );
}
