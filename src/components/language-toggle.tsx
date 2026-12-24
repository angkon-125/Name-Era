"use client";

import { Languages } from "lucide-react";
import { useLocale, useCopy } from "@/lib/i18n/client";

export function LanguageToggle() {
  const { locale, setLocale } = useLocale();
  const copy = useCopy();
  const next = locale === "bn" ? "en" : "bn";
  return <button onClick={() => setLocale(next)} className="flex items-center gap-1.5 rounded-full border border-emerald/15 px-3 py-1.5 text-xs font-bold text-emerald transition hover:border-gold hover:text-emerald dark:border-sage/20 dark:text-sage" aria-label={`Switch language to ${next === "en" ? "English" : "Bangla"}`}><Languages size={14} aria-hidden="true" />{copy.language}</button>;
}
