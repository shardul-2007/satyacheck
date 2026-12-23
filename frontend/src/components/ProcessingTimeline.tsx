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
    <ol className="space-y-3 rounded-xl border border-[#E4DDD0] bg-white p-4 shadow-sm">
      {stages.map((stage) => (
        <li key={stage.label} className="flex items-start gap-3 text-xs">
          {stage.status === "done" && (
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6F4E]"
              aria-hidden="true"
            />
          )}
          {stage.status === "active" && (
            <Loader2
              className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-[#C25934]"
              aria-hidden="true"
            />
          )}
          {stage.status === "error" && (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B33A3A]" aria-hidden="true" />
          )}
          {stage.status === "pending" && (
            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#D6CEC0]" aria-hidden="true" />
          )}
          <div>
            <p
              className={`font-semibold ${
                stage.status === "error"
                  ? "text-[#B33A3A]"
                  : stage.status === "done"
                    ? "text-[#1C1917]"
                    : "text-[#57534E]"
              }`}
            >
              {stage.label}
            </p>
            {stage.detail && <p className="mt-0.5 text-[#57534E]">{stage.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
