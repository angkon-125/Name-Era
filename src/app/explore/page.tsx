import type { Metadata } from "next";
import { ExploreBrowser } from "@/components/explore-browser";
import { ReviewBanner } from "@/components/review-banner";
import { getCurrentRecords } from "@/lib/data/records";

export const metadata: Metadata = { title: "Explore names", description: "Browse Name Era by origin, usage, letter and meaning.", robots: { index: true, follow: true } };

export default function ExplorePage() {
  const records = getCurrentRecords();
  return <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16"><div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.2em] text-gold">Explore · ঘুরে দেখুন</p><h1 className="serif mt-3 text-5xl font-semibold text-emerald dark:text-sage sm:text-6xl">Find a name by its shape, source or story.</h1><p className="mt-5 text-lg text-muted dark:text-sage/70">Filters use documented fields only. They do not infer gender, popularity or personality.</p></div><div className="mt-8"><ReviewBanner /><div className="mt-5"><ExploreBrowser records={records} /></div></div></section>;
}
