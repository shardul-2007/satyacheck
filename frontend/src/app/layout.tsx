import type { Metadata } from "next";
import { JetBrains_Mono, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const fontSerif = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SatyaCheck — The Trust Layer for AI Document Intelligence",
    template: "%s | SatyaCheck",
  },
  description:
    "Trust every answer. Verify every claim. Abstain when uncertain. Evidence-grounded verification for BharatGen Patram 1.5.",
  applicationName: "SatyaCheck",
  openGraph: {
    title: "SatyaCheck — The Trust Layer for AI Document Intelligence",
    description:
      "Evidence-grounded verification, targeted consistency rechecks, deterministic validation, and selective abstention for Patram 1.5.",
    type: "website",
    siteName: "SatyaCheck",
  },
  twitter: {
    card: "summary_large_image",
    title: "SatyaCheck — The Trust Layer for AI Document Intelligence",
    description: "Trust every answer. Verify every claim. Abstain when uncertain.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fontSans.variable} ${fontSerif.variable} ${fontMono.variable}`}
    >
      <body className="bg-stationery-pattern flex min-h-screen flex-col font-sans text-[#1C1917] antialiased selection:bg-[#D95D39]/15 selection:text-[#1C1917]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#C25934] focus:px-3.5 py-2 focus:text-xs focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        <Navbar />
        <div id="main-content" className="flex-1">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  );
}
