import type { Metadata } from "next";
import { FullNameAnalyzer } from "@/components/full-name-analyzer";

export const metadata: Metadata = { title: "Analyze a full name", description: "Privately inspect documented components of a full name.", robots: { index: false, follow: false } };

export default function AnalyzePage() {
  return <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16"><div className="mx-auto max-w-4xl"><p className="text-sm font-bold uppercase tracking-[0.2em] text-gold">Analyze · বিশ্লেষণ</p><h1 className="serif mt-3 text-5xl font-semibold text-emerald dark:text-sage sm:text-6xl">Keep every part visible.</h1><p className="mt-5 max-w-2xl text-lg text-muted dark:text-sage/70">Whole phrases are matched before documented compounds. Unknown parts stay unknown; Name Era never invents a combined meaning.</p></div><div className="mt-8"><FullNameAnalyzer /></div></section>;
}
