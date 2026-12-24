"use client";

import { Check, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useCopy } from "@/lib/i18n/client";

export function ShareButton({ title, url }: { title: string; url: string }) {
  const copy = useCopy();
  const [done, setDone] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  useEffect(() => setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title, url });
      else if (navigator.clipboard) await navigator.clipboard.writeText(url);
      else throw new Error("Clipboard unavailable");
      setDone(true);
      window.setTimeout(() => setDone(false), 1800);
    } catch {
      // A cancelled native share is not an error to surface.
    }
  };
  return <button onClick={share} className="inline-flex items-center gap-2 rounded-full border border-emerald/20 px-4 py-2.5 text-sm font-bold text-emerald transition hover:border-gold dark:border-sage/20 dark:text-sage" aria-label={`${copy.share} ${title}`}>{done ? <Check size={17} /> : canNativeShare ? <Share2 size={17} /> : <Link2 size={17} />}{done ? "Copied" : copy.share}</button>;
}
