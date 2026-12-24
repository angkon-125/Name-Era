import type { Metadata } from "next";
import { FavoritesPanel } from "@/components/favorites-panel";
import { getCurrentRecords } from "@/lib/data/records";

export const metadata: Metadata = { title: "Favorites", description: "Your locally saved Name Era entries.", robots: { index: false, follow: false } };

export default function FavoritesPage() {
  return <section className="mx-auto max-w-5xl px-5 py-12 lg:px-8 lg:py-16"><p className="text-sm font-bold uppercase tracking-[0.2em] text-gold">Favorites · পছন্দের নাম</p><h1 className="serif mt-3 text-5xl font-semibold text-emerald dark:text-sage sm:text-6xl">Names you want to keep close.</h1><p className="mt-5 max-w-2xl text-lg text-muted dark:text-sage/70">Favorites are opt-in and stored only in this browser. Clearing them does not affect the dictionary.</p><div className="mt-8"><FavoritesPanel records={getCurrentRecords()} /></div></section>;
}
