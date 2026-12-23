import React from "react";
import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";

import type { DecisionOutcome } from "@/types/audit";

export function DecisionBadge({ decision }: { decision: DecisionOutcome }) {
  if (decision === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-950/70 px-2.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-700/60">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        VERIFIED
      </span>
    );
  }
  if (decision === "REVIEW_REQUIRED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-950/70 px-2.5 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-700/60">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        REVIEW_REQUIRED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-red-950/70 px-2.5 py-1 text-xs font-semibold text-red-300 ring-1 ring-red-700/60">
      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      ABSTAIN
    </span>
  );
}
