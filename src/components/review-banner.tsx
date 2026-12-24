import { Info } from "lucide-react";
import { isLocalPreview } from "@/lib/data/records";

export function ReviewBanner({ compact = false }: { compact?: boolean }) {
  if (!isLocalPreview()) return null;
  return <aside className={`flex gap-3 rounded-2xl border border-gold/30 bg-gold/10 text-sm text-emerald dark:text-sage ${compact ? "p-3" : "p-4"}`} role="status"><Info className="mt-0.5 shrink-0 text-gold" size={18} aria-hidden="true" /><div><strong>স্থানীয় ডেমো · সম্পাদকীয় পর্যালোচনা বাকি</strong><p className="mt-1 text-emerald/75 dark:text-sage/75">Source links are recorded, but these preview entries have not received Name Era human editorial approval.</p></div></aside>;
}
