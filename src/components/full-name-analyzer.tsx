"use client";

import Link from "next/link";
import { AlertCircle, CheckCircle2, CircleHelp, LoaderCircle } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useCopy } from "@/lib/i18n/client";
import { loadSearchIndex } from "@/lib/search/client";
import { analyzeFullName, type AnalysisPart } from "@/lib/search/compound";
import type { SearchIndexEntry } from "@/lib/search/index";

export function FullNameAnalyzer() {
  const copy = useCopy();
  const [value, setValue] = useState("");
  const [parts, setParts] = useState<AnalysisPart[]>([]);
  const [loading, setLoading] = useState(false);
  const composing = useRef(false);
  const runId = useRef(0);
  const run = useCallback(async (nextValue: string) => {
    setValue(nextValue);
    const trimmed = nextValue.trim();
    if (!trimmed) { setParts([]); return; }
    const id = ++runId.current;
    setLoading(true);
    try {
      const index: SearchIndexEntry[] = await loadSearchIndex();
      if (id === runId.current) setParts(analyzeFullName(trimmed, index));
    } finally {
      if (id === runId.current) setLoading(false);
    }
  }, []);
  return <div className="mx-auto max-w-4xl">
    <div className="rounded-[2rem] border border-emerald/10 bg-white/70 p-5 shadow-soft dark:border-sage/10 dark:bg-white/[0.04] sm:p-8"><label htmlFor="full-name" className="serif text-3xl font-semibold text-emerald dark:text-sage">Type a full name</label><p className="mt-2 text-sm text-muted dark:text-sage/65">Abdul Rahman plus an unknown component will stay ordered and visible.</p><div className="mt-5 flex items-center gap-3 rounded-2xl border border-emerald/15 bg-ivory px-4 py-2 dark:border-sage/15 dark:bg-night"><input id="full-name" value={value} onChange={(event) => { if (!composing.current) void run(event.target.value); else setValue(event.target.value); }} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={(event) => { composing.current = false; void run(event.currentTarget.value); }} className="min-w-0 flex-1 border-0 bg-transparent py-3 text-lg text-charcoal outline-none placeholder:text-muted/60 dark:text-sage" placeholder="Abdul Rahman Zaman / আব্দুর রহমান …" dir="auto" autoComplete="off" spellCheck={false} />{loading && <LoaderCircle className="animate-spin text-gold" size={20} aria-label="Analyzing" />}</div><p className="mt-4 text-sm text-muted dark:text-sage/65">{copy.privateNote}</p></div>
    {parts.length > 0 && <section className="mt-6" aria-live="polite"><h2 className="text-sm font-bold uppercase tracking-[0.18em] text-gold">Ordered components · ক্রমানুসারে অংশ</h2><div className="mt-3 grid gap-3">{parts.map((part, index) => <div key={`${part.value}-${index}`} className={`rounded-2xl border p-4 ${part.state === "unknown" ? "border-gold/30 bg-gold/10" : "border-emerald/10 bg-white/60 dark:border-sage/10 dark:bg-white/[0.04]"}`}><div className="flex items-start gap-3">{part.state === "matched" ? <CheckCircle2 className="mt-1 shrink-0 text-emerald dark:text-sage" size={19} /> : part.state === "ambiguous" ? <CircleHelp className="mt-1 shrink-0 text-gold" size={19} /> : <AlertCircle className="mt-1 shrink-0 text-gold" size={19} />}<div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-emerald dark:text-sage">{part.value}</span>{part.compound && <span className="rounded-full bg-sage px-2 py-0.5 text-xs font-bold text-emerald dark:bg-sage/15 dark:text-sage">compound kept intact</span>}{part.state === "unknown" && <span className="rounded-full bg-gold/20 px-2 py-0.5 text-xs font-bold text-emerald dark:text-sage">{copy.unknownPart}</span>}</div>{part.candidates.length > 0 && <div className="mt-3 grid gap-2 sm:grid-cols-2">{part.candidates.map((candidate) => <Link key={candidate.id} href={`/name/${candidate.slug}`} className="rounded-xl border border-emerald/10 p-3 hover:border-gold dark:border-sage/10"><span className="font-semibold text-emerald dark:text-sage">{candidate.forms.en}</span><span className="bengali ml-2 text-muted dark:text-sage/70">{candidate.forms.bn}</span><p className="mt-1 text-sm text-muted dark:text-sage/65">{candidate.meaning.en.join(" · ")} · {candidate.origin.join(" · ")}</p></Link>)}</div>}{part.state === "unknown" && <p className="mt-2 text-sm text-emerald/75 dark:text-sage/75">No reliable entry matched this component; it is kept as typed.</p>}</div></div></div>)}</div></section>}
  </div>;
}
