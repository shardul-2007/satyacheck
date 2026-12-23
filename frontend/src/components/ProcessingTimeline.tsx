import React from "react";
import { CheckCircle2, Circle, Loader2, XCircle } from "lucide-react";

export type TimelineStageStatus = "pending" | "active" | "done" | "error";

export interface TimelineStage {
  label: string;
  status: TimelineStageStatus;
  detail?: string;
}

export function ProcessingTimeline({ stages }: { stages: TimelineStage[] }) {
  return (
    <ol className="space-y-2.5 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
      {stages.map((stage) => (
        <li key={stage.label} className="flex items-start gap-3 text-xs">
          {stage.status === "done" && (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          )}
          {stage.status === "active" && (
            <Loader2
              className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-indigo-400"
              aria-hidden="true"
            />
          )}
          {stage.status === "error" && (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
          )}
          {stage.status === "pending" && (
            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
          )}
          <div>
            <p
              className={`font-medium ${
                stage.status === "error"
                  ? "text-red-300"
                  : stage.status === "done"
                    ? "text-slate-100"
                    : "text-slate-300"
              }`}
            >
              {stage.label}
            </p>
            {stage.detail && <p className="mt-0.5 text-slate-400">{stage.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
