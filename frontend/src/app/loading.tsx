import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-7xl items-center justify-center px-4 py-16">
      <div className="flex items-center gap-3 rounded-xl border border-[#E4DDD0] bg-white px-5 py-3.5 text-xs font-medium text-[#57534E] shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin text-[#D95D39]" aria-hidden="true" />
        <span>Loading SatyaCheck…</span>
      </div>
    </main>
  );
}
