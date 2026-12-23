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
    <div className="space-y-4 rounded-xl border border-[#E4DDD0] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DDD0] pb-3">
        <h3 className="font-serif text-base font-semibold text-[#1C1917]">
          Per-Category Silent Error Escape Rate (Lower is Better)
        </h3>
        <div className="flex items-center gap-4 text-xs text-[#57534E]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#B4690E]" /> Patram Alone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#2F6F4E]" /> SatyaCheck
          </span>
        </div>
      </div>

      <div className="space-y-3.5">
        {categories.map((cat) => {
          const baseSer = baselineByCat[cat]?.silent_error_escape_rate;
          const scSer = satyacheckByCat[cat]?.silent_error_escape_rate;
          const basePct = baseSer !== null && baseSer !== undefined ? Math.round(baseSer * 100) : 0;
          const scPct = scSer !== null && scSer !== undefined ? Math.round(scSer * 100) : 0;

          return (
            <div key={cat} className="space-y-1.5 text-xs">
              <div className="flex flex-wrap justify-between gap-2 text-[#1C1917]">
                <span className="font-mono text-[11px] font-medium">{cat}</span>
                <span className="text-[#57534E]">
                  Baseline: {baseSer === null || baseSer === undefined ? "N/A" : `${basePct}%`} ·
                  SatyaCheck: {scSer === null || scSer === undefined ? "N/A" : `${scPct}%`}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
                  <div className="h-full bg-[#B4690E]" style={{ width: `${basePct}%` }} />
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
                  <div className="h-full bg-[#2F6F4E]" style={{ width: `${scPct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
