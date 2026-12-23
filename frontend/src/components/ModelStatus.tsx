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
      <div className="flex items-center gap-2 rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs text-[#57534E]">
        <Loader2 className="h-4 w-4 animate-spin text-[#C25934]" aria-hidden="true" />
        Checking backend and Patram 1.5 availability…
      </div>
    );
  }

  if (error || !health) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-[#E8B8B8] bg-[#FDF0F0] p-4 text-xs text-[#B33A3A]"
      >
        <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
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
    <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isReady ? (
            <CheckCircle2 className="h-4 w-4 text-[#2F6F4E]" aria-hidden="true" />
          ) : isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#C25934]" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-[#B4690E]" aria-hidden="true" />
          )}
          <span className="font-semibold text-[#1C1917]">{state}</span>
        </div>
        <span className="rounded-md bg-[#F3EFE6] px-2 py-0.5 font-mono text-[11px] text-[#57534E]">
          {health.patram.provider} · {health.patram.model_id}
        </span>
      </div>
      <p className="mt-2 text-[#57534E]">{health.patram.detail}</p>
    </div>
  );
}
