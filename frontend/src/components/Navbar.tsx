"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";

import { SatyaCheckLogoMark } from "@/components/DocumentIllustrations";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/workspace", label: "Workspace" },
  { href: "/viewer", label: "Document Viewer" },
  { href: "/benchmarks", label: "Benchmarks" },
  { href: "/methodology", label: "Methodology" },
  { href: "/status", label: "System Status" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DDD0] bg-[#FAF8F4]/95 backdrop-blur-sm">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6"
      >
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-lg transition-opacity hover:opacity-90"
        >
          <SatyaCheckLogoMark className="h-8 w-8" />
          <div className="flex flex-col">
            <span className="font-serif text-lg font-semibold leading-none tracking-tight text-[#1C1917]">
              SatyaCheck
            </span>
            <span className="mt-0.5 hidden text-[11px] font-medium text-[#57534E] xl:inline">
              The Trust Layer for AI Document Intelligence
            </span>
          </div>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#FDF1EC] text-[#D95D39] ring-1 ring-[#D95D39]/30"
                    : "text-[#57534E] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/workspace"
            className="ml-2 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D95D39] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#BE4B2A] active:scale-[0.98]"
          >
            Open Workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-label="Toggle navigation menu"
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg border border-[#E4DDD0] bg-white p-2 text-[#1C1917] transition-colors hover:bg-[#F3EFE6] lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-[#E4DDD0] bg-[#FAF8F4] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? "bg-[#FDF1EC] text-[#D95D39]"
                      : "text-[#57534E] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/workspace"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D95D39] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Open Workspace <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
