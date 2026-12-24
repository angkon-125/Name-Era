"use client";

import Link from "next/link";
import { Filter, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import type { NameRecord } from "@/lib/data/schema";
import { useCopy } from "@/lib/i18n/client";
import { recordToIndexEntry, type SearchResult } from "@/lib/search/index";
import { ResultCard } from "./result-card";

export function ExploreBrowser({ records }: { records: NameRecord[] }) {
  const copy = useCopy();
  const [origin, setOrigin] = useState("all");
  const [usage, setUsage] = useState("all");
  const [letter, setLetter] = useState("all");
  const [meaning, setMeaning] = useState("");
  const letters = useMemo(() => [...new Set(records.map((record) => record.forms.en[0]?.toUpperCase()).filter(Boolean))].sort(), [records]);
  const origins = useMemo(() => [...new Set(records.flatMap((record) => record.origin))].sort(), [records]);
  const usages = useMemo(() => [...new Set(records.flatMap((record) => record.usage))].sort(), [records]);
  const filtered = useMemo(() => records.filter((record) => {
    const meaningKey = meaning.trim().toLocaleLowerCase();
    const meaningMatches = !meaningKey || [...record.meaning.bn, ...record.meaning.en, ...record.tags].some((value) => value.toLocaleLowerCase().includes(meaningKey));
    return (origin === "all" || record.origin.includes(origin as never)) && (usage === "all" || record.usage.includes(usage)) && (letter === "all" || record.forms.en[0]?.toUpperCase() === letter) && meaningMatches;
  }), [letter, meaning, origin, records, usage]);
  const results: SearchResult[] = filtered.map((record) => ({ entry: recordToIndexEntry(record), matchType: "exact", score: 0 }));

  return <div>
    {records.length === 0 ? <div className="rounded-2xl border border-gold/30 bg-gold/10 p-7"><h2 className="font-bold text-emerald dark:text-sage">No reviewed names are public yet.</h2><p className="mt-2 text-sm text-emerald/75 dark:text-sage/75">The production-safe collection is intentionally empty until human review is recorded. The local dev preview has source-checked records.</p><Link href="/sources" className="mt-4 inline-block font-semibold text-emerald underline decoration-gold dark:text-sage">Read the editorial method</Link></div> : <>
      <div className="rounded-2xl border border-emerald/10 bg-white/65 p-4 dark:border-sage/10 dark:bg-white/[0.04]"><div className="mb-4 flex items-center gap-2 text-sm font-bold text-emerald dark:text-sage"><Filter size={17} className="text-gold" />Filter the collection</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label className="text-sm text-muted dark:text-sage/70"><span className="mb-1 block font-semibold">Origin</span><select value={origin} onChange={(event) => setOrigin(event.target.value)} className="w-full rounded-xl border border-emerald/15 bg-ivory px-3 py-2 text-charcoal dark:border-sage/15 dark:bg-night dark:text-sage"><option value="all">All origins</option>{origins.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm text-muted dark:text-sage/70"><span className="mb-1 block font-semibold">Usage</span><select value={usage} onChange={(event) => setUsage(event.target.value)} className="w-full rounded-xl border border-emerald/15 bg-ivory px-3 py-2 text-charcoal dark:border-sage/15 dark:bg-night dark:text-sage"><option value="all">All documented usage</option>{usages.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm text-muted dark:text-sage/70"><span className="mb-1 block font-semibold">Letter</span><select value={letter} onChange={(event) => setLetter(event.target.value)} className="w-full rounded-xl border border-emerald/15 bg-ivory px-3 py-2 text-charcoal dark:border-sage/15 dark:bg-night dark:text-sage"><option value="all">Any Latin initial</option>{letters.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm text-muted dark:text-sage/70"><span className="mb-1 block font-semibold">Meaning</span><input value={meaning} onChange={(event) => setMeaning(event.target.value)} placeholder="light / আলো" className="w-full rounded-xl border border-emerald/15 bg-ivory px-3 py-2 text-charcoal placeholder:text-muted/60 dark:border-sage/15 dark:bg-night dark:text-sage" /></label></div></div>
      <div className="mt-6 flex items-center justify-between gap-4 text-sm text-muted dark:text-sage/65"><span>{filtered.length} of {records.length} entries</span>{(origin !== "all" || usage !== "all" || letter !== "all" || meaning) && <button onClick={() => { setOrigin("all"); setUsage("all"); setLetter("all"); setMeaning(""); }} className="font-semibold text-emerald underline decoration-gold dark:text-sage">Clear filters</button>}</div>
      {results.length > 0 ? <div className="mt-4 grid gap-3 md:grid-cols-2">{results.map((result) => <ResultCard key={result.entry.id} result={result} copy={copy} />)}</div> : <div className="mt-5 rounded-2xl border border-emerald/10 p-8 text-center dark:border-sage/10"><SearchX className="mx-auto text-gold" size={26} /><p className="mt-3 font-semibold text-emerald dark:text-sage">No entry matches these filters.</p><p className="mt-1 text-sm text-muted dark:text-sage/65">Try clearing one filter.</p></div>}
    </>}
  </div>;
}
