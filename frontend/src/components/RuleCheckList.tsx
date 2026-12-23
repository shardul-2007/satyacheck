import React from "react";
import { Check, Minus, X } from "lucide-react";

import type { RuleEvaluation } from "@/types/audit";

export function RuleCheckList({ rules }: { rules: RuleEvaluation[] }) {
  if (rules.length === 0) {
    return (
      <p className="text-xs text-[#57534E]">
        No deterministic rules applicable to this field.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {rules.map((r) => (
        <li
          key={r.rule_id}
          className="rounded-lg border border-[#E4DDD0] bg-[#FAF7F2] p-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-[#1C1917]">
              <code className="mr-1.5 rounded bg-[#F3EFE6] px-1.5 py-0.5 text-[11px] text-[#C25934]">
                {r.rule_id}
              </code>
              {r.rule_name}
            </span>
            {r.status === "PASS" && (
              <span className="inline-flex items-center gap-1 rounded border border-[#B8D7C4] bg-[#EEF6F1] px-2 py-0.5 text-[10px] font-semibold text-[#2F6F4E]">
                <Check className="h-3 w-3" aria-hidden="true" /> PASS
              </span>
            )}
            {r.status === "FAIL" && (
              <span className="inline-flex items-center gap-1 rounded border border-[#E8B8B8] bg-[#FDF0F0] px-2 py-0.5 text-[10px] font-semibold text-[#B33A3A]">
                <X className="h-3 w-3" aria-hidden="true" /> FAIL
              </span>
            )}
            {r.status === "NOT_APPLICABLE" && (
              <span className="inline-flex items-center gap-1 rounded border border-[#E4DDD0] bg-[#F3EFE6] px-2 py-0.5 text-[10px] font-medium text-[#57534E]">
                <Minus className="h-3 w-3" aria-hidden="true" /> NOT_APPLICABLE
              </span>
            )}
          </div>
          <p className="mt-1 text-[#57534E]">{r.explanation}</p>
        </li>
      ))}
    </ul>
  );
}
