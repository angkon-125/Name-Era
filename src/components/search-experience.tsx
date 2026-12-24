"use client";

import Link from "next/link";
import { ArrowRight, LoaderCircle, Search, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useCopy } from "@/lib/i18n/client";
import { fuzzySearch } from "@/lib/search/fuzzy";
import { loadSearchIndex } from "@/lib/search/client";
import { searchIndex, type SearchIndexEntry, type SearchResult } from "@/lib/search/index";
import { DEFAULT_TRANSLITERATION_MAPPINGS, type TransliterationMapping } from "@/lib/search/transliteration";
import { ResultCard } from "./result-card";

const examples = ["Noor", "নূর", "نور", "আলো", "Abdul Rahman"];

export function SearchExperience({ compact = false, transliterationMappings = DEFAULT_TRANSLITERATION_MAPPINGS }: { compact?: boolean; transliterationMappings?: readonly TransliterationMapping[] }) {
  const copy = useCopy();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [indexReady, setIndexReady] = useState(false);
  const [error, setError] = useState(false);
  const composing = useRef(false);
  const runId = useRef(0);

  const runSearch = useCallback(async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setResults([]);
      setSearched(false);
      return;
    }
    const id = ++runId.current;
    setLoading(true);
    setSearched(true);
    setError(false);
    try {
      const index: SearchIndexEntry[] = await loadSearchIndex();
      if (id !== runId.current) return;
      setIndexReady(true);
      let matches = searchIndex(trimmed, index, 8, { transliterationMappings });
      if (matches.length === 0) matches = await fuzzySearch(trimmed, index, 5, { transliterationMappings });
      if (id === runId.current) setResults(matches);
    } catch {
      if (id === runId.current) {
        setResults([]);
        setError(true);
      }
    } finally {
      if (id === runId.current) setLoading(false);
    }
  }, [transliterationMappings]);

  const clear = () => {
    runId.current += 1;
    setQuery("");
    setResults([]);
    setSearched(false);
    setLoading(false);
  };

  const onChange = (value: string) => {
    setQuery(value);
    if (!composing.current) void runSearch(value);
  };

  return (
    <div className="w-full">
      <form onSubmit={(event) => { event.preventDefault(); void runSearch(query); }} role="search" className={`relative rounded-[1.6rem] border border-emerald/15 bg-white p-2 shadow-soft dark:border-sage/20 dark:bg-white/[0.06] ${compact ? "max-w-2xl" : ""}`}>
        <div className="flex items-center gap-3">
          <Search className="ml-3 shrink-0 text-emerald/55 dark:text-sage/65" size={22} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => onChange(event.target.value)}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={(event) => { composing.current = false; void runSearch(event.currentTarget.value); }}
            className="min-w-0 flex-1 border-0 bg-transparent px-1 py-3 text-base text-charcoal outline-none placeholder:text-muted/75 dark:text-white dark:placeholder:text-sage/55"
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchQuestion}
            dir="auto"
            autoComplete="off"
            spellCheck={false}
          />
          {query && <button type="button" onClick={clear} className="rounded-full p-2 text-muted hover:bg-sage/60 dark:text-sage/70 dark:hover:bg-sage/10" aria-label={copy.clear}><X size={18} /></button>}
          <button type="submit" className="rounded-full bg-emerald px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald/90 disabled:opacity-60" disabled={loading}>{loading ? <LoaderCircle className="animate-spin" size={18} aria-label="Loading" /> : copy.searchButton}</button>
        </div>
      </form>
      {!compact && <p className="mt-3 text-center text-sm text-emerald/65 dark:text-sage/65">{copy.searchHint}</p>}
      {!compact && <div className="mt-5 flex flex-wrap justify-center gap-2" aria-label="Search examples">
        {examples.map((example) => <button key={example} onClick={() => { setQuery(example); void runSearch(example); }} className="rounded-full border border-emerald/15 bg-white/60 px-3 py-1.5 text-sm text-emerald transition hover:border-gold hover:bg-gold/10 dark:border-sage/15 dark:bg-white/[0.04] dark:text-sage">{example}</button>)}
      </div>}

      {searched && <section className="mt-8" aria-live="polite" aria-label="Search results">
        <div className="mb-3 flex items-center justify-between gap-4"><p className="text-sm font-semibold text-muted dark:text-sage/70">{loading ? "Searching…" : results.length > 0 ? `${results.length} ${results.length === 1 ? "result" : "results"}` : copy.noResults}</p>{indexReady && <span className="text-xs text-muted/70 dark:text-sage/50">{query}</span>}</div>
        {results.length > 0 ? <div className="grid gap-3">{results.map((result) => <ResultCard key={`${result.entry.id}-${result.matchType}`} result={result} copy={copy} />)}</div> : <div className="rounded-2xl border border-emerald/10 bg-white/60 p-6 text-center dark:border-sage/10 dark:bg-white/[0.04]"><p className="font-semibold text-emerald dark:text-sage">{error ? "The local index is not available yet." : copy.noMeaning}</p><p className="mt-2 text-sm text-muted dark:text-sage/65">{error ? "Start the local preview with npm run dev, or run npm run build:index first." : "Try a documented spelling, browse the collection, or clear the search."}</p><div className="mt-4 flex justify-center gap-3"><button className="rounded-full border border-emerald/20 px-4 py-2 text-sm font-semibold text-emerald dark:border-sage/20 dark:text-sage" onClick={clear}>{copy.clear}</button><Link className="inline-flex items-center gap-2 rounded-full bg-emerald px-4 py-2 text-sm font-semibold text-white" href="/explore">{copy.browse}<ArrowRight size={15} /></Link></div></div>}
      </section>}
    </div>
  );
}
