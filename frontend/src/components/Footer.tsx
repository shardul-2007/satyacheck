import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { SatyaCheckLogoMark } from "@/components/DocumentIllustrations";

export function Footer() {
  return (
    <footer className="border-t border-[#E4DDD0] bg-[#F3EFE6]/70">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <SatyaCheckLogoMark className="h-7 w-7" />
              <span className="font-serif text-base font-semibold text-[#1C1917]">
                SatyaCheck
              </span>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-[#57534E]">
              The Trust Layer for AI Document Intelligence. Built for BharatGen Patram Innovision
              Hackathon 2026 (Track 3: Zero Silent Errors).
            </p>
            <p className="text-[11px] font-medium text-[#57534E]">
              Trust every answer. Verify every claim. Abstain when uncertain.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold uppercase tracking-wider text-[#1C1917]">Product</p>
            <ul className="space-y-1.5 text-[#57534E]">
              <li>
                <Link href="/workspace" className="hover:text-[#C25934]">
                  Verification Workspace
                </Link>
              </li>
              <li>
                <Link href="/viewer" className="hover:text-[#C25934]">
                  Document Viewer
                </Link>
              </li>
              <li>
                <Link href="/benchmarks" className="hover:text-[#C25934]">
                  Silent Error Benchmark
                </Link>
              </li>
              <li>
                <Link href="/status" className="hover:text-[#C25934]">
                  System Status
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold uppercase tracking-wider text-[#1C1917]">
              Documentation &amp; Model
            </p>
            <ul className="space-y-1.5 text-[#57534E]">
              <li>
                <Link href="/methodology" className="hover:text-[#C25934]">
                  Verification Methodology
                </Link>
              </li>
              <li>
                <a
                  href="https://huggingface.co/bharatgenai/Patram1.5-7B"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#C25934]"
                >
                  Patram 1.5 Model Card <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/shardul-2007/satyacheck"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#C25934]"
                >
                  GitHub Repository <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E4DDD0] pt-5 text-[11px] text-[#57534E]">
          <span>Apache-2.0 Open Source · Synthetic-Only Benchmark Suite</span>
          <span>Powered by BharatGen Patram 1.5 (bharatgenai/Patram1.5-7B)</span>
        </div>
      </div>
    </footer>
  );
}
