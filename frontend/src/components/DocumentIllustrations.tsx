import React from "react";

export function SatyaCheckLogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#1C1917" />
      <rect
        x="8"
        y="7"
        width="15"
        height="19"
        rx="2"
        fill="#FAF7F2"
        stroke="#E4DDD0"
        strokeWidth="1"
      />
      <rect
        x="12"
        y="10"
        width="16"
        height="20"
        rx="2"
        fill="#F3EFE6"
        stroke="#C25934"
        strokeWidth="1.4"
      />
      <path d="M15.5 15H24.5" stroke="#57534E" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M15.5 18.5H21.5" stroke="#A8A29E" strokeWidth="1.3" strokeLinecap="round" />
      <path
        d="M16 23.5L18.5 26L24.5 20"
        stroke="#2F6F4E"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeroDocumentCluster() {
  return (
    <div className="flex flex-wrap items-center gap-3" aria-hidden="true">
      {/* Mini Stacked PDF Sheets */}
      <div className="flex items-center gap-2.5 rounded-xl border border-[#E4DDD0] bg-white px-3 py-2 shadow-sm">
        <svg viewBox="0 0 36 40" fill="none" className="h-8 w-7 shrink-0">
          <rect x="4" y="5" width="22" height="28" rx="2" fill="#F3EFE6" stroke="#D6CEC0" />
          <rect x="9" y="2" width="22" height="28" rx="2" fill="#FFFFFF" stroke="#1C1917" strokeWidth="1.2" />
          <path d="M13 9H27M13 14H24M13 19H21" stroke="#57534E" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="13" y="23" width="9" height="4" rx="1" fill="#FDF1EC" stroke="#C25934" strokeWidth="0.9" />
        </svg>
        <div className="text-[11px] leading-tight">
          <p className="font-semibold text-[#1C1917]">Page-Level PDF</p>
          <p className="text-[#57534E]">SHA-256 traced</p>
        </div>
      </div>

      {/* Mini Hardcover Reference Book */}
      <div className="flex items-center gap-2.5 rounded-xl border border-[#E4DDD0] bg-white px-3 py-2 shadow-sm">
        <svg viewBox="0 0 36 40" fill="none" className="h-8 w-7 shrink-0">
          <rect x="6" y="4" width="23" height="31" rx="2.5" fill="#C25934" />
          <rect x="6" y="4" width="5" height="31" rx="1.5" fill="#9E4222" />
          <rect x="14" y="10" width="11" height="6" rx="1" fill="#FAF7F2" />
          <path d="M14 22H24M14 26H21" stroke="#FAF7F2" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <div className="text-[11px] leading-tight">
          <p className="font-semibold text-[#1C1917]">Evidence Ledger</p>
          <p className="text-[#57534E]">Quotes &amp; rules</p>
        </div>
      </div>

      {/* Verification Stamp */}
      <div className="flex items-center gap-2.5 rounded-xl border border-[#B8D7C4] bg-[#EEF6F1] px-3 py-2 shadow-sm">
        <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7 shrink-0">
          <circle cx="18" cy="18" r="14" stroke="#2F6F4E" strokeWidth="1.6" strokeDasharray="3 2" />
          <circle cx="18" cy="18" r="10.5" stroke="#2F6F4E" strokeWidth="1.2" />
          <path
            d="M13.5 18.2L16.7 21.4L23 15"
            stroke="#2F6F4E"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div className="text-[11px] leading-tight">
          <p className="font-semibold text-[#2F6F4E]">Audit Stamp</p>
          <p className="text-[#3B6B51]">Zero silent errors</p>
        </div>
      </div>
    </div>
  );
}

export function MiniInvoiceIllustration({ className = "h-10 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 46" fill="none" className={className} aria-hidden="true">
      <path
        d="M6 4C6 2.89543 6.89543 2 8 2H26L34 10V42C34 43.1046 33.1046 44 32 44H8C6.89543 44 6 43.1046 6 42V4Z"
        fill="#FFFFFF"
        stroke="#D6CEC0"
        strokeWidth="1.4"
      />
      <path d="M26 2V10H34" fill="#F3EFE6" stroke="#D6CEC0" strokeWidth="1.2" />
      <path d="M11 15H24M11 21H29M11 26H22" stroke="#57534E" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="11" y="32" width="18" height="6" rx="1.5" fill="#FDF1EC" stroke="#C25934" strokeWidth="1.1" />
    </svg>
  );
}

export function MiniReportIllustration({ className = "h-10 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 46" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="6" width="26" height="34" rx="2" fill="#F3EFE6" stroke="#D6CEC0" strokeWidth="1.2" />
      <rect x="9" y="3" width="26" height="34" rx="2" fill="#FFFFFF" stroke="#1C1917" strokeWidth="1.3" />
      <rect x="13" y="9" width="7" height="7" rx="1.5" fill="#EEF6F1" stroke="#2F6F4E" strokeWidth="1.1" />
      <path d="M23 11H31M23 15H29M13 22H31M13 27H26" stroke="#57534E" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function MiniScanIllustration({ className = "h-10 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 46" fill="none" className={className} aria-hidden="true">
      <rect x="7" y="4" width="26" height="38" rx="2.5" fill="#FFFFFF" stroke="#D6CEC0" strokeWidth="1.4" />
      <path d="M12 13H28M12 19H25M12 29H22M12 34H27" stroke="#A8A29E" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M3 24H37" stroke="#C25934" strokeWidth="2" strokeLinecap="round" />
      <rect x="10" y="21" width="20" height="6" rx="1" fill="#C25934" fillOpacity="0.1" />
    </svg>
  );
}
