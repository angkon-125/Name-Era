"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useCopy } from "@/lib/i18n/client";
import { readFavorites, writeFavorites } from "@/lib/storage/preferences";

export function FavoriteButton({ id }: { id: string }) {
  const copy = useCopy();
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(readFavorites().value.includes(id)), [id]);
  const toggle = () => {
    const current = readFavorites().value;
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    const didWrite = writeFavorites(next);
    if (didWrite) {
      setSaved(next.includes(id));
      window.dispatchEvent(new CustomEvent("name-era:favorites-changed"));
    }
  };
  return <button onClick={toggle} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold transition ${saved ? "border-gold bg-gold/10 text-emerald dark:text-sage" : "border-emerald/20 text-emerald hover:border-gold dark:border-sage/20 dark:text-sage"}`} aria-pressed={saved}>{saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}{saved ? copy.saved : copy.save}</button>;
}
