import Link from "next/link";
import { ArrowRight, BookOpen, ShieldCheck, Sparkles } from "lucide-react";
import { SearchExperience } from "@/components/search-experience";
import { ReviewBanner } from "@/components/review-banner";
import { getDailyRecord, getCurrentRecords } from "@/lib/data/records";

export default function HomePage() {
  const daily = getDailyRecord();
  const records = getCurrentRecords();
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-emerald/10 dark:border-sage/10">
        <div className="hero-celestial-background absolute inset-0 z-0" aria-hidden="true" />
        <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:py-24">
          <div>
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.25em] text-gold">Name Era · নেম এরা</p>
            <h1 className="serif max-w-2xl text-5xl font-semibold leading-[1.02] tracking-tight text-emerald dark:text-sage sm:text-7xl">Every name has a story.<span className="mt-3 block bengali text-4xl font-semibold sm:text-6xl">প্রতিটি নামের পেছনে আছে একটি গল্প।</span></h1>
            <p className="mt-6 max-w-xl text-lg text-charcoal/70 dark:text-sage/70">A careful, local-first name dictionary for Bangladesh — with the meaning above the noise, and evidence beside it.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/explore" className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-3 font-bold text-white transition hover:bg-emerald/90">Browse the collection <ArrowRight size={17} /></Link><Link href="/sources" className="rounded-full border border-emerald/20 px-5 py-3 font-bold text-emerald transition hover:border-gold dark:border-sage/20 dark:text-sage">How it works</Link></div>
          </div>
          <div className="rounded-[2rem] border border-emerald/10 bg-white/75 p-5 shadow-soft dark:border-sage/10 dark:bg-white/[0.05] sm:p-8"><h2 className="mb-4 text-center text-2xl font-semibold text-emerald dark:text-sage">আপনার নামের অর্থ কী?</h2><SearchExperience /><p className="mt-5 text-center text-xs text-muted dark:text-sage/55">Bangla · Latin · Arabic · mixed script</p></div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 pt-8 lg:px-8"><ReviewBanner /></div>
      <section className="mx-auto grid max-w-7xl gap-5 px-5 py-12 md:grid-cols-3 lg:px-8">
        {[{ icon: ShieldCheck, title: "Evidence first", body: "Sources and claims stay visible. A dictionary gloss is not silently turned into a promise about personality or destiny." }, { icon: BookOpen, title: "Scripts together", body: "Search Bangla, Latin, Arabic and mixed forms without erasing meaningful script distinctions." }, { icon: Sparkles, title: "Private by default", body: "Favorites and display preferences stay on this device. Full-name analysis is never submitted." }].map(({ icon: Icon, title, body }) => <div key={title} className="rounded-2xl border border-emerald/10 bg-white/50 p-5 dark:border-sage/10 dark:bg-white/[0.03]"><Icon className="text-gold" size={22} /><h2 className="mt-4 font-bold text-emerald dark:text-sage">{title}</h2><p className="mt-2 text-sm text-muted dark:text-sage/65">{body}</p></div>)}
      </section>
      {daily && <section className="mx-auto max-w-7xl px-5 pb-16 lg:px-8"><div className="flex flex-col justify-between gap-6 rounded-[2rem] bg-emerald p-6 text-white sm:p-10 md:flex-row md:items-center"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-gold">আজকের আবিষ্কার · Today’s discovery</p><h2 className="serif mt-3 text-4xl font-semibold">{daily.forms.en}</h2><p className="bengali mt-1 text-xl text-sage">{daily.forms.bn}</p><p className="mt-4 max-w-xl text-white/75">{daily.meaning.en.join(" · ")} · {daily.origin.join(" · ")}</p></div><Link href={`/name/${daily.slug}`} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-ivory px-5 py-3 font-bold text-emerald transition hover:bg-white">Read the entry <ArrowRight size={17} /></Link></div></section>}
      {!daily && <section className="mx-auto max-w-7xl px-5 pb-16 lg:px-8"><div className="rounded-2xl border border-gold/30 bg-gold/10 p-6"><h2 className="font-bold text-emerald dark:text-sage">Publication is paused pending human editorial review.</h2><p className="mt-2 max-w-2xl text-sm text-emerald/75 dark:text-sage/75">The app is implemented, but this production-safe build has no human-reviewed records yet. Run the local dev preview to inspect source-checked entries with their banner.</p></div></section>}
      {records.length > 0 && <section className="mx-auto max-w-7xl px-5 pb-16 text-center lg:px-8"><p className="text-sm text-muted dark:text-sage/60">{records.length} source-checked local preview entries are available.</p></section>}
    </>
  );
}
