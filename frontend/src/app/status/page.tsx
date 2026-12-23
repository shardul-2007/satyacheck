"use client";

import React, { useEffect, useState } from "react";

import { ModelStatus } from "@/components/ModelStatus";
import { fetchSystemStatus } from "@/lib/api";
import type { SystemStatusResponse } from "@/types/audit";

export default function SystemStatusPage() {
  const [statusData, setStatusData] = useState<SystemStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSystemStatus()
      .then(setStatusData)
      .catch((err) => setError(err instanceof Error ? err.message : "Backend offline"))
      .finally(() => setLoading(false));
  }, []);

  const healthProxy = statusData
    ? {
        status: statusData.status === "ready" ? ("ok" as const) : ("degraded" as const),
        service: "SatyaCheck API",
        version: "0.1.0",
        environment: statusData.environment,
        patram: statusData.patram,
      }
    : null;

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="border-b border-[#E4DDD0] pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C25934]">
          Runtime Diagnostics
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">System Status</h1>
        <p className="mt-1 text-xs text-[#57534E]">
          Live backend readiness, Patram 1.5 provider availability, and last benchmark run. No
          credentials or secrets are ever exposed here.
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="font-serif text-base font-semibold text-[#1C1917]">
          Patram 1.5 &amp; Backend Readiness
        </h2>
        <ModelStatus health={healthProxy} loading={loading} error={error} />
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-base font-semibold text-[#1C1917]">
          Last Benchmark Run
        </h2>
        {statusData?.last_benchmark_available ? (
          <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs text-[#57534E] shadow-sm">
            <p>
              Mode:{" "}
              <code className="font-semibold text-[#C25934]">
                {statusData.last_benchmark_run_mode}
              </code>
            </p>
            <p className="mt-1">
              Timestamp: <code className="text-[#1C1917]">{statusData.last_benchmark_timestamp}</code>
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs text-[#57534E]">
            No benchmark run found.
          </div>
        )}
      </section>
    </main>
  );
}
