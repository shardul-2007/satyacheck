import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { SatyaCheckLogoMark } from "@/components/DocumentIllustrations";

export function Footer() {
  return (
    <footer className="border-t border-[#E4DDD0] bg-[#F3EFE6]/90">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <SatyaCheckLogoMark className="h-7 w-7" />
              <span className="font-serif text-base font-semibold text-[#1C1917]">
                SatyaCheck
              </span>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-[#57534E]">
              The Trust Layer for AI Document Intelligence. Trust every answer. Verify every
              claim. Abstain when uncertain.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-semibold uppercase tracking-wider text-[#1C1917]">Product</p>
            <ul className="space-y-2 text-[#57534E]">
              <li>
                <Link href="/" className="hover:text-[#D95D39]">
                  Overview
                </Link>
              </li>
              <li>
                <Link href="/workspace" className="hover:text-[#D95D39]">
                  Verification Workspace
                </Link>
              </li>
              <li>
                <Link href="/viewer" className="hover:text-[#D95D39]">
                  Document Viewer
                </Link>
              </li>
              <li>
                <Link href="/benchmarks" className="hover:text-[#D95D39]">
                  Benchmarks
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-semibold uppercase tracking-wider text-[#1C1917]">Documentation</p>
            <ul className="space-y-2 text-[#57534E]">
              <li>
                <Link href="/methodology" className="hover:text-[#D95D39]">
                  Verification Methodology
                </Link>
              </li>
              <li>
                <Link href="/status" className="hover:text-[#D95D39]">
                  System Status
                </Link>
              </li>
              <li>
                <a
                  href="https://huggingface.co/bharatgenai/Patram1.5-7B"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#D95D39]"
                >
                  Patram 1.5 Model Card <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/shardul-2007/satyacheck"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#D95D39]"
                >
                  GitHub Repository <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-semibold uppercase tracking-wider text-[#1C1917]">Governance</p>
            <ul className="space-y-2 text-[#57534E]">
              <li>BharatGen Patram Innovision 2026</li>
              <li>Track 3: Zero Silent Errors</li>
              <li>License: Apache-2.0</li>
              <li>Benchmarks: Synthetic-only fixtures</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[#E4DDD0] pt-5 text-[11px] text-[#57534E] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 SatyaCheck · Apache-2.0 Open Source</p>
          <p>Built around BharatGen Patram 1.5 (bharatgenai/Patram1.5-7B)</p>
        </div>
      </div>
    </footer>
  );
}
