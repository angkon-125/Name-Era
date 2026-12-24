import Link from "next/link";
import { ExternalLink, Quote, Sparkles } from "lucide-react";
import type { NameRecord } from "@/lib/data/schema";
import { directionForScript, languageLabel, scriptClass } from "@/lib/data/script";
import { FavoriteButton } from "./favorite-button";
import { ReviewBanner } from "./review-banner";
import { ShareButton } from "./share-button";

export function NameDetails({ record, related }: { record: NameRecord; related: NameRecord[] }) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3000";
  const canonical = `${siteUrl}/name/${record.slug}`;
  return (
    <article className="mx-auto max-w-5xl px-5 py-10 lg:px-8 lg:py-16">
      <ReviewBanner />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-gold">{record.origin.join(" · ")} · {record.kind === "compound" ? "Compound name" : "Name entry"}</p>
          <h1 className="serif break-words text-6xl font-semibold leading-none text-emerald dark:text-sage sm:text-8xl">{record.forms.en}</h1>
          <p className="bengali mt-4 break-words text-3xl text-charcoal/80 dark:text-sage/80" lang="bn" dir="ltr">{record.forms.bn}</p>
          {record.forms.ar && <p className="arabic mt-2 break-words text-3xl text-charcoal/70 dark:text-sage/70" lang="ar" dir="rtl">{record.forms.ar}</p>}
          {record.forms.fa && <p className="arabic mt-2 break-words text-3xl text-charcoal/70 dark:text-sage/70" lang="fa" dir="rtl">{record.forms.fa}</p>}
          {record.forms.original && <p className={`mt-2 break-words text-2xl text-charcoal/70 dark:text-sage/70 ${scriptClass(record.script)}`} lang={record.language} dir={directionForScript(record.script)}>{record.forms.original}</p>}
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-muted dark:text-sage/65"><span className="rounded-full border border-emerald/10 px-3 py-1 dark:border-sage/20">ভাষার প্রসঙ্গ · Language: {languageLabel(record.language, "ভাষার প্রসঙ্গ অজানা · pending")}</span><span className="rounded-full border border-emerald/10 px-3 py-1 dark:border-sage/20">লিপি · Script: {record.script}</span></div>
          <div className="mt-8 flex flex-wrap gap-3"><FavoriteButton id={record.id} /><ShareButton title={`${record.forms.en} · Name Era`} url={canonical} /></div>
        </div>
        <div className="rounded-[2rem] border border-emerald/10 bg-sage/50 p-6 dark:border-sage/10 dark:bg-sage/10 sm:p-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald/60 dark:text-sage/60">অর্থ · Meaning</p>
          {record.kind === "compound" && !record.combinedMeaningSupported ? <div className="mt-5"><p className="text-xl font-semibold text-emerald dark:text-sage">Combined meaning not claimed</p><p className="bengali mt-2 text-lg text-emerald/75 dark:text-sage/75">এই পুরো নামের সম্মিলিত অর্থের জন্য নির্ভরযোগ্য উৎস পাওয়া যায়নি। নীচে অংশগুলোর তথ্য আলাদা করে দেখুন।</p></div> : <div className="mt-5 grid gap-4"><div><p className="bengali text-3xl font-semibold text-emerald dark:text-sage">{record.meaning.bn.join(" · ")}</p></div><div><p className="text-xl font-semibold text-emerald/85 dark:text-sage/85">{record.meaning.en.join(" · ")}</p></div></div>}
          <div className="mt-6 flex flex-wrap gap-2">{record.tags.map((tag) => <span key={tag} className="rounded-full border border-emerald/10 px-3 py-1 text-xs font-semibold text-emerald/70 dark:border-sage/20 dark:text-sage/70">{tag}</span>)}</div>
        </div>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {record.pronunciation && <section className="rounded-2xl border border-emerald/10 p-5 dark:border-sage/10"><h2 className="font-bold text-emerald dark:text-sage">উচ্চারণ · Pronunciation</h2><p className="mt-3 text-lg text-charcoal/80 dark:text-sage/80">{record.pronunciation.ipa}</p>{record.pronunciation.note && <p className="mt-2 text-sm text-muted dark:text-sage/65">{record.pronunciation.note}</p>}{record.pronunciationBn && <p className="bengali mt-2 text-sm text-muted dark:text-sage/65">বাংলা উচ্চারণ: {record.pronunciationBn}</p>}</section>}
        <section className="rounded-2xl border border-emerald/10 p-5 dark:border-sage/10"><h2 className="font-bold text-emerald dark:text-sage">ব্যবহার · Usage</h2><p className="mt-3 text-sm text-muted dark:text-sage/70">{record.usage.join(" · ")}</p></section>
        <section className="rounded-2xl border border-emerald/10 p-5 dark:border-sage/10"><h2 className="font-bold text-emerald dark:text-sage">ভিন্ন বানান · Variants</h2><div className="mt-3 flex flex-wrap gap-2">{[...record.aliases.bn, ...record.aliases.en, ...record.aliases.ar, ...record.aliases.fa].length > 0 ? [...record.aliases.bn, ...record.aliases.en, ...record.aliases.ar, ...record.aliases.fa].map((alias) => <span key={alias} className="rounded-full bg-sage/60 px-3 py-1 text-sm text-emerald dark:bg-sage/10 dark:text-sage">{alias}</span>) : <span className="text-sm text-muted dark:text-sage/65">No documented variants in this record.</span>}</div></section>
        {record.components && <section className="rounded-2xl border border-gold/30 bg-gold/10 p-5 dark:border-gold/30"><div className="flex items-center gap-2 font-bold text-emerald dark:text-sage"><Sparkles size={17} />Documented components</div><p className="mt-3 text-sm text-emerald/75 dark:text-sage/75">The compound is kept intact; its component records are shown separately.</p><div className="mt-3 flex flex-wrap gap-2">{record.components.map((id) => <Link key={id} href={`/name/${related.find((item) => item.id === id)?.slug ?? id}`} className="rounded-full border border-emerald/20 px-3 py-1 text-sm font-semibold text-emerald hover:border-gold dark:border-sage/20 dark:text-sage">{related.find((item) => item.id === id)?.forms.en ?? id}</Link>)}</div></section>}
      </div>

      <section className="mt-10 rounded-2xl border border-emerald/10 p-5 dark:border-sage/10 sm:p-7"><div className="flex items-center gap-2"><Quote className="text-gold" size={18} aria-hidden="true" /><h2 className="font-bold text-emerald dark:text-sage">রেফারেন্স · References</h2></div><ol className="mt-5 grid gap-4">{record.sources.map((source, index) => <li key={`${source.url}-${source.claim}`} className="rounded-xl bg-ivory p-4 dark:bg-white/[0.04]"><div className="flex gap-3"><span className="font-mono text-xs text-gold">{String(index + 1).padStart(2, "0")}</span><div><p className="font-semibold text-emerald dark:text-sage">{source.claim}</p><p className="mt-1 text-sm text-muted dark:text-sage/65">Locator: {source.locator}</p><a href={source.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-emerald underline decoration-gold/50 underline-offset-4 dark:text-sage">Open source <ExternalLink size={14} /></a></div></div></li>)}</ol></section>
      {related.length > 0 && <section className="mt-10"><h2 className="serif text-3xl font-semibold text-emerald dark:text-sage">সম্পর্কিত নাম · Related entries</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{related.map((item) => <Link key={item.id} href={`/name/${item.slug}`} className="rounded-2xl border border-emerald/10 p-4 transition hover:border-gold dark:border-sage/10"><span className="font-semibold text-emerald dark:text-sage">{item.forms.en}</span><span className="bengali ml-3 text-muted dark:text-sage/70">{item.forms.bn}</span><p className="mt-1 text-sm text-muted dark:text-sage/60">{item.meaning.en.join(" · ")}</p></Link>)}</div></section>}
    </article>
  );
}
