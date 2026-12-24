import type { Locale } from "../i18n/strings";

const FAVORITES_KEY = "name-era:favorites";
const LOCALE_KEY = "name-era:locale";
const THEME_KEY = "name-era:theme";

function storage() {
  if (typeof window === "undefined") return null;
  try {
    const candidate = window.localStorage;
    const probe = "__name_era_probe__";
    candidate.setItem(probe, "1");
    candidate.removeItem(probe);
    return candidate;
  } catch {
    return null;
  }
}

export function storageAvailable() {
  return storage() !== null;
}

export function readFavorites() {
  const store = storage();
  if (!store) return { value: [] as string[], available: false };
  try {
    const parsed = JSON.parse(store.getItem(FAVORITES_KEY) ?? "[]") as unknown;
    return { value: Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [], available: true };
  } catch {
    return { value: [], available: true };
  }
}

export function writeFavorites(ids: string[]) {
  const store = storage();
  if (!store) return false;
  try {
    store.setItem(FAVORITES_KEY, JSON.stringify([...new Set(ids)]));
    return true;
  } catch {
    return false;
  }
}

export function readLocale(): Locale {
  const store = storage();
  if (!store) return "bn";
  return store.getItem(LOCALE_KEY) === "en" ? "en" : "bn";
}

export function writeLocale(locale: Locale) {
  const store = storage();
  try {
    store?.setItem(LOCALE_KEY, locale);
  } catch {
    // Preference storage is optional.
  }
}

export function readTheme() {
  const store = storage();
  return store?.getItem(THEME_KEY) === "dark" ? "dark" : "light";
}

export function writeTheme(theme: "light" | "dark") {
  const store = storage();
  try {
    store?.setItem(THEME_KEY, theme);
  } catch {
    // Preference storage is optional.
  }
}
