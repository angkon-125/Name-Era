import type { Metadata } from "next";
import { NameCardStudio } from "@/components/name-card-studio";
import { ReviewBanner } from "@/components/review-banner";
import { getCurrentRecords } from "@/lib/data/records";

export const metadata: Metadata = { title: "Name card studio", description: "Create a local Name Era card as a PNG.", robots: { index: false, follow: false } };

export default function CardPage() {
  const records = getCurrentRecords();
  return <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8 lg:py-16"><p className="text-sm font-bold uppercase tracking-[0.2em] text-gold">Card studio · কার্ড</p><h1 className="serif mt-3 text-5xl font-semibold text-emerald dark:text-sage sm:text-6xl">Make the meaning shareable.</h1><p className="mt-5 max-w-2xl text-lg text-muted dark:text-sage/70">Choose a documented entry, theme and size. The PNG is composed in your browser and never uploaded.</p><div className="mt-6"><ReviewBanner /></div><div className="mt-8"><NameCardStudio records={records} /></div></section>;
}
