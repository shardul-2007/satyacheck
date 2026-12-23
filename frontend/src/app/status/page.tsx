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
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">System Status</h1>
        <p className="mt-1 text-xs text-slate-400">
          Live backend readiness, Patram 1.5 provider availability, and last benchmark run. No
          credentials or secrets are ever exposed here.
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-200">Patram 1.5 & Backend Readiness</h2>
        <ModelStatus health={healthProxy} loading={loading} error={error} />
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-200">Last Benchmark Run</h2>
        {statusData?.last_benchmark_available ? (
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-300">
            <p>
              Mode: <code className="text-indigo-300">{statusData.last_benchmark_run_mode}</code>
            </p>
            <p className="mt-1 text-slate-400">
              Timestamp: <code>{statusData.last_benchmark_timestamp}</code>
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400">
            No benchmark run found.
          </div>
        )}
      </section>
    </main>
  );
}
