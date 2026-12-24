import Link from "next/link";
import { ArrowUpRight, Languages } from "lucide-react";
import { directionForScript, languageLabel, scriptClass } from "@/lib/data/script";
import type { SearchResult } from "@/lib/search/index";
import type { Copy } from "@/lib/i18n/strings";

function matchLabel(result: SearchResult, copy: Copy) {
  if (result.matchType === "suggestion") return copy.suggestion;
  if (result.matchType === "transliteration") return copy.transliteration;
  if (result.matchType === "meaning") return copy.meaningMatch;
  if (result.matchType === "prefix") return copy.prefix;
  return copy.exact;
}

export function ResultCard({ result, copy }: { result: SearchResult; copy: Copy }) {
  const { entry } = result;
  return (
    <Link href={`/name/${entry.slug}`} className="group block rounded-2xl border border-emerald/10 bg-white/70 p-4 shadow-card transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-soft dark:border-sage/10 dark:bg-white/[0.04]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-gold">
            <span>{matchLabel(result, copy)}</span>
            {entry.kind === "compound" && <span className="rounded-full bg-sage px-2 py-0.5 text-emerald dark:bg-sage/15 dark:text-sage">{copy.compound}</span>}
          </div>
          <h3 className="serif break-words text-2xl font-semibold text-emerald dark:text-sage">{entry.forms.en}</h3>
          <p className="bengali mt-0.5 break-words text-lg text-charcoal/80 dark:text-sage/80" lang="bn" dir="ltr">{entry.forms.bn}</p>
          {entry.forms.ar && <p className="arabic mt-1 break-words text-lg text-charcoal/65 dark:text-sage/65" lang="ar" dir="rtl">{entry.forms.ar}</p>}
          {entry.forms.fa && <p className="arabic mt-1 break-words text-lg text-charcoal/65 dark:text-sage/65" lang="fa" dir="rtl">{entry.forms.fa}</p>}
          {entry.forms.original && <p className={`mt-1 break-words text-lg text-charcoal/65 dark:text-sage/65 ${scriptClass(entry.script)}`} lang={entry.language ?? undefined} dir={directionForScript(entry.script)}>{entry.forms.original}</p>}
        </div>
        <ArrowUpRight className="mt-1 shrink-0 text-emerald/40 transition group-hover:text-gold dark:text-sage/40" size={20} aria-hidden="true" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted dark:text-sage/70">
        <span>{entry.origin.join(" · ")}</span>
        <span aria-hidden="true">•</span>
        <span className="bengali">{entry.meaning.bn.join(" · ")}</span>
        <span className="rounded-full border border-emerald/10 px-2 py-0.5 text-xs dark:border-sage/20">{copy.languageContext}: {languageLabel(entry.language, copy.languageContextPending)} · {copy.script}: {entry.script ?? "Latn"}</span>
        {entry.forms.original && <span className="inline-flex items-center gap-1" lang={entry.language ?? undefined}><Languages size={14} aria-hidden="true" />{entry.forms.original}</span>}
      </div>
      {result.matchType === "suggestion" && <p className="mt-3 text-xs text-muted dark:text-sage/60">{copy.suggestionDisclaimer}</p>}
    </Link>
  );
}
