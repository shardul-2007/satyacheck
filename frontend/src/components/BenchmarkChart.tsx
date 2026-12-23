import React from "react";
import type { BenchmarkMetricSet } from "@/types/audit";

export function BenchmarkChart({
  baselineByCat,
  satyacheckByCat,
}: {
  baselineByCat: Record<string, BenchmarkMetricSet>;
  satyacheckByCat: Record<string, BenchmarkMetricSet>;
}) {
  const categories = Object.keys(satyacheckByCat);

  return (
    <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-100">
          Per-Category Silent Error Escape Rate (Lower is Better)
        </h3>
        <div className="flex items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Patram Alone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> SatyaCheck
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {categories.map((cat) => {
          const baseSer = baselineByCat[cat]?.silent_error_escape_rate;
          const scSer = satyacheckByCat[cat]?.silent_error_escape_rate;
          const basePct = baseSer !== null && baseSer !== undefined ? Math.round(baseSer * 100) : 0;
          const scPct = scSer !== null && scSer !== undefined ? Math.round(scSer * 100) : 0;

          return (
            <div key={cat} className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-300">
                <span className="font-mono text-[11px]">{cat}</span>
                <span className="text-slate-400">
                  Baseline: {baseSer === null || baseSer === undefined ? "N/A" : `${basePct}%`} ·
                  SatyaCheck: {scSer === null || scSer === undefined ? "N/A" : `${scPct}%`}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded bg-slate-800">
                  <div className="h-full bg-amber-500" style={{ width: `${basePct}%` }} />
                </div>
                <div className="h-2 w-full overflow-hidden rounded bg-slate-800">
                  <div className="h-full bg-emerald-500" style={{ width: `${scPct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
