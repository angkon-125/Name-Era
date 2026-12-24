"use client";

import Link from "next/link";
import { BookmarkX, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { NameRecord } from "@/lib/data/schema";
import { useCopy } from "@/lib/i18n/client";
import { readFavorites, storageAvailable, writeFavorites } from "@/lib/storage/preferences";

export function FavoritesPanel({ records }: { records: NameRecord[] }) {
  const copy = useCopy();
  const [ids, setIds] = useState<string[]>([]);
  const [available, setAvailable] = useState(true);
  const refresh = () => { const result = readFavorites(); setIds(result.value); setAvailable(result.available); };
  useEffect(() => { refresh(); const handler = () => refresh(); window.addEventListener("name-era:favorites-changed", handler); return () => window.removeEventListener("name-era:favorites-changed", handler); }, []);
  const items = ids.map((id) => records.find((record) => record.id === id)).filter((record): record is NameRecord => Boolean(record));
  const remove = (id: string) => { writeFavorites(ids.filter((item) => item !== id)); refresh(); };
  const clear = () => { writeFavorites([]); refresh(); };
  return <div>{!available || !storageAvailable() ? <div className="mb-5 rounded-2xl border border-gold/30 bg-gold/10 p-4 text-sm text-emerald/80 dark:text-sage/80">Browser storage is disabled, so favorites cannot be saved. The dictionary still works without it.</div> : null}{items.length > 0 ? <><div className="mb-4 flex items-center justify-between gap-4"><p className="text-sm text-muted dark:text-sage/65">{items.length} saved locally</p><button onClick={clear} className="inline-flex items-center gap-2 text-sm font-semibold text-emerald underline decoration-gold dark:text-sage"><Trash2 size={15} />Clear all</button></div><div className="grid gap-3 sm:grid-cols-2">{items.map((record) => <div key={record.id} className="flex items-center justify-between gap-3 rounded-2xl border border-emerald/10 bg-white/60 p-4 dark:border-sage/10 dark:bg-white/[0.04]"><Link href={`/name/${record.slug}`} className="min-w-0"><p className="serif truncate text-2xl font-semibold text-emerald dark:text-sage">{record.forms.en}</p><p className="bengali text-muted dark:text-sage/70">{record.forms.bn} · {record.meaning.en.join(" · ")}</p></Link><button onClick={() => remove(record.id)} className="rounded-full p-2 text-muted hover:bg-gold/10 hover:text-emerald dark:text-sage/65" aria-label={`${copy.clear} ${record.forms.en}`}><BookmarkX size={18} /></button></div>)}</div></> : <div className="rounded-2xl border border-emerald/10 p-8 text-center dark:border-sage/10"><p className="font-semibold text-emerald dark:text-sage">No saved names yet.</p><p className="mt-2 text-sm text-muted dark:text-sage/65">Use Save on a name page. Only entry IDs are stored locally.</p></div>}</div>;
}
