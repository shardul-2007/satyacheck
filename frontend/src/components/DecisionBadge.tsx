import React from "react";
import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";

import type { DecisionOutcome } from "@/types/audit";

export function DecisionBadge({ decision }: { decision: DecisionOutcome }) {
  if (decision === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#A7D7CC] bg-[#E9F5F2] px-2.5 py-1 text-xs font-semibold text-[#2E7D6B]">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        VERIFIED
      </span>
    );
  }
  if (decision === "REVIEW_REQUIRED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E8C975] bg-[#FEF5D4] px-2.5 py-1 text-xs font-semibold text-[#A66300]">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        REVIEW_REQUIRED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E8B8B8] bg-[#FDF0F0] px-2.5 py-1 text-xs font-semibold text-[#B33A3A]">
      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      ABSTAIN
    </span>
  );
}
