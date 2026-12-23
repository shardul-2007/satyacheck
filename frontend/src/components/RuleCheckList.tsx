import React from "react";
import { Check, Minus, X } from "lucide-react";

import type { RuleEvaluation } from "@/types/audit";

export function RuleCheckList({ rules }: { rules: RuleEvaluation[] }) {
  if (rules.length === 0) {
    return (
      <p className="text-xs text-slate-400">
        No deterministic rules applicable to this field.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {rules.map((r) => (
        <li
          key={r.rule_id}
          className="rounded-md border border-slate-800 bg-slate-950/60 p-2.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-slate-200">
              <code className="mr-1.5 text-[11px] text-indigo-300">{r.rule_id}</code>
              {r.rule_name}
            </span>
            {r.status === "PASS" && (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-950/70 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                <Check className="h-3 w-3" aria-hidden="true" /> PASS
              </span>
            )}
            {r.status === "FAIL" && (
              <span className="inline-flex items-center gap-1 rounded bg-red-950/70 px-2 py-0.5 text-[10px] font-semibold text-red-300">
                <X className="h-3 w-3" aria-hidden="true" /> FAIL
              </span>
            )}
            {r.status === "NOT_APPLICABLE" && (
              <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                <Minus className="h-3 w-3" aria-hidden="true" /> NOT_APPLICABLE
              </span>
            )}
          </div>
          <p className="mt-1 text-slate-400">{r.explanation}</p>
        </li>
      ))}
    </ul>
  );
}
