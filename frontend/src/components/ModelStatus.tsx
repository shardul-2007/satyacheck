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
      <div className="flex items-center gap-2 rounded-xl border border-[#E4DDD0] bg-white p-4 text-xs text-[#57534E] shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin text-[#D95D39]" aria-hidden="true" />
        Checking backend and Patram 1.5 availability…
      </div>
    );
  }

  if (error || !health) {
    const isUnconfiguredProd = Boolean(error?.includes("not configured for production"));
    return (
      <div
        role="alert"
        className={`flex items-start gap-2.5 rounded-xl border p-4 text-xs shadow-sm ${
          isUnconfiguredProd
            ? "border-[#E8C975] bg-[#FEF5D4] text-[#A66300]"
            : "border-[#E8B8B8] bg-[#FDF0F0] text-[#B33A3A]"
        }`}
      >
        {isUnconfiguredProd ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <div>
          <p className="font-semibold">
            {isUnconfiguredProd ? "Backend Not Connected Yet" : "Backend Unreachable"}
          </p>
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
            <CheckCircle2 className="h-4 w-4 text-[#2E7D6B]" aria-hidden="true" />
          ) : isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#D95D39]" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-[#A66300]" aria-hidden="true" />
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
