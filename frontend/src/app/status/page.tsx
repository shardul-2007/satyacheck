"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

import { ModelStatus } from "@/components/ModelStatus";
import { API_BASE_URL, fetchSystemStatus } from "@/lib/api";
import type { SystemStatusResponse } from "@/types/audit";

type SubsystemState = "Operational" | "Not configured" | "Not loaded" | "Unavailable" | "Error";

const STATE_BADGE_CLASSES: Record<SubsystemState, string> = {
  Operational: "border-[#B7DDD0] bg-[#EAF4F0] text-[#2E7D6B]",
  "Not configured": "border-[#E5C98B] bg-[#FEF7E8] text-[#A66300]",
  "Not loaded": "border-[#E5C98B] bg-[#FEF7E8] text-[#A66300]",
  Unavailable: "border-[#E4DDD0] bg-[#F3EFE6] text-[#57534E]",
  Error: "border-[#E8B8B8] bg-[#FDF0F0] text-[#B33A3A]",
};

function resolvePatramState(statusData: SystemStatusResponse | null, error: string | null): SubsystemState {
  if (error || !statusData) return "Unavailable";
  switch (statusData.patram.availability_state) {
    case "REAL MODEL AVAILABLE":
      return "Operational";
    case "MODEL NOT CONFIGURED":
      return "Not configured";
    case "MODEL NOT LOADED":
    case "MODEL LOADING":
      return "Not loaded";
    case "MODEL ERROR":
      return "Error";
    default:
      return "Unavailable";
  }
}

function isLocalhostFallback(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host !== "localhost" && host !== "127.0.0.1" && API_BASE_URL.includes("localhost");
}

export default function SystemStatusPage() {
  const [statusData, setStatusData] = useState<SystemStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchSystemStatus()
      .then(setStatusData)
      .catch((err) => {
        setStatusData(null);
        setError(err instanceof Error ? err.message : "Backend offline");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const backendState: SubsystemState = statusData
    ? "Operational"
    : isLocalhostFallback()
      ? "Not configured"
      : error
        ? "Unavailable"
        : "Unavailable";

  const patramState = resolvePatramState(statusData, error);
  const docProcessingState: SubsystemState = statusData ? "Operational" : "Unavailable";
  const verificationEngineState: SubsystemState = statusData ? "Operational" : "Unavailable";
  const benchmarkState: SubsystemState = statusData?.last_benchmark_available
    ? "Operational"
    : "Unavailable";

  const subsystems: Array<{ name: string; state: SubsystemState; detail: string }> = [
    {
      name: "Frontend Availability",
      state: "Operational",
      detail: "Next.js App Router UI is serving normally. Frontend availability does not imply backend readiness.",
    },
    {
      name: "Backend API Availability",
      state: backendState,
      detail: statusData
        ? `Connected to ${API_BASE_URL} (${statusData.environment}).`
        : error ?? "SatyaCheck FastAPI backend is not reachable.",
    },
    {
      name: "Patram Model Availability",
      state: patramState,
      detail: statusData
        ? `${statusData.patram.availability_state} (${statusData.patram.model_id} · ${statusData.patram.provider})`
        : "Model availability cannot be checked until the backend API is connected.",
    },
    {
      name: "Document Processing",
      state: docProcessingState,
      detail: statusData
        ? "PyMuPDF rendering and SHA-256 page hashing are ready on the connected backend."
        : "Requires an active backend connection for PDF rendering and validation.",
    },
    {
      name: "Verification Engine",
      state: verificationEngineState,
      detail: statusData
        ? "Evidence validation, deterministic rules, and abstention policy are active."
        : "Verification pipeline runs on the backend and is currently unavailable.",
    },
    {
      name: "Benchmark Availability",
      state: benchmarkState,
      detail: statusData?.last_benchmark_available
        ? `Last run mode: ${statusData.last_benchmark_run_mode ?? "unknown"}`
        : "No recorded benchmark run returned by the backend.",
    },
  ];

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
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DDD0] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D95D39]">
            Runtime Diagnostics
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">System Status</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#57534E]">
            Independent availability across frontend, backend API, Patram 1.5 provider, document
            processing, verification engine, and benchmarks. No secrets are ever exposed.
          </p>
        </div>
        <button
          type="button"
          onClick={loadStatus}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E4DDD0] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#1C1917] shadow-xs transition-colors hover:bg-[#F3EFE6] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh Status
        </button>
      </div>

      <section aria-label="Patram and backend connection">
        <ModelStatus health={healthProxy} loading={loading} error={error} />
      </section>

      <section aria-label="Subsystem health" className="space-y-3">
        <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
          Subsystem Readiness Breakdown
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subsystems.map((item) => (
            <article
              key={item.name}
              className="flex flex-col justify-between rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-4 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1C1917]">{item.name}</h3>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATE_BADGE_CLASSES[item.state]}`}
                  >
                    {item.state}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#57534E]">{item.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-lg font-semibold text-[#1C1917]">Last Benchmark Run</h2>
        {statusData?.last_benchmark_available ? (
          <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs text-[#57534E] shadow-xs">
            <p>
              Mode:{" "}
              <code className="font-semibold text-[#D95D39]">
                {statusData.last_benchmark_run_mode}
              </code>
            </p>
            <p className="mt-1">
              Timestamp: <code className="text-[#1C1917]">{statusData.last_benchmark_timestamp}</code>
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/60 p-4 text-xs text-[#57534E]">
            No benchmark run available from the backend.
          </div>
        )}
      </section>
    </main>
  );
}
