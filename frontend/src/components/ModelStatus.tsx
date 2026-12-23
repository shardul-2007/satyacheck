import React from "react";
import { AlertTriangle, CheckCircle2, Loader2, XCircle } from "lucide-react";

import type { HealthResponse } from "@/types/audit";

export function ModelStatus({
  health,
  loading,
  error,
}: {
  health: HealthResponse | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" aria-hidden="true" />
        Checking backend and Patram 1.5 availability…
      </div>
    );
  }

  if (error || !health) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-lg border border-red-800/70 bg-red-950/40 p-4 text-xs text-red-200"
      >
        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
        <div>
          <p className="font-semibold">Backend Unreachable</p>
          <p className="mt-0.5">{error ?? "Could not reach SatyaCheck API."}</p>
        </div>
      </div>
    );
  }

  const state = health.patram.availability_state;
  const isReady = state === "REAL MODEL AVAILABLE";
  const isLoading = state === "MODEL LOADING";

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isReady ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          ) : isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-indigo-400" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden="true" />
          )}
          <span className="font-semibold text-slate-100">{state}</span>
        </div>
        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
          {health.patram.provider} · {health.patram.model_id}
        </span>
      </div>
      <p className="mt-2 text-slate-300">{health.patram.detail}</p>
    </div>
  );
}
