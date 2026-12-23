import React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";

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
      <div className="flex items-center gap-2.5 rounded-xl border border-[#E4DDD0] bg-white px-4 py-3 text-xs text-[#57534E] shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin text-[#D95D39]" aria-hidden="true" />
        Checking SatyaCheck backend and Patram 1.5 availability…
      </div>
    );
  }

  if (error || !health) {
    return (
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DDD0] bg-white px-4 py-3.5 text-xs shadow-sm"
      >
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D39]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#1C1917]">Backend connection unavailable</p>
            <p className="mt-0.5 text-[#57534E]">
              Document verification will be available when the SatyaCheck API is configured.
            </p>
          </div>
        </div>
        <Link
          href="/status"
          className="shrink-0 rounded-lg border border-[#D6CEC0] bg-[#FAF8F4] px-3 py-1.5 font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE6]"
        >
          System Status →
        </Link>
      </div>
    );
  }

  const state = health.patram.availability_state;
  const isReady = state === "REAL MODEL AVAILABLE";
  const isLoading = state === "MODEL LOADING";

  return (
    <div className="rounded-xl border border-[#E4DDD0] bg-white px-4 py-3.5 text-xs shadow-sm">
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
      <p className="mt-1.5 text-[#57534E]">{health.patram.detail}</p>
    </div>
  );
}
