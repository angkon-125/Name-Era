"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { copy, type Locale } from "./strings";
import { readLocale, writeLocale } from "../storage/preferences";

type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void };
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("bn");
  useEffect(() => setLocaleState(readLocale()), []);
  const setLocale = (next: Locale) => {
    setLocaleState(next);
    writeLocale(next);
  };
  return <LocaleContext.Provider value={{ locale, setLocale }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useLocale must be used inside LocaleProvider");
  return context;
}

export function useCopy() {
  const { locale } = useLocale();
  return useMemo(() => copy[locale], [locale]);
}
