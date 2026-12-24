const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/gu;

export function normalizeKey(value: string, language?: string) {
  const normalized = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  try {
    return language ? normalized.toLocaleLowerCase(language) : normalized.toLocaleLowerCase();
  } catch {
    return normalized.toLocaleLowerCase();
  }
}

export function normalizeArabicKey(value: string) {
  return normalizeKey(value).replace(ARABIC_MARKS, "").replace(/ـ/gu, "");
}

export function isArabicScript(value: string) {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u.test(value);
}

export function uniqueNormalized(values: string[]) {
  return [...new Set(values.flatMap((value) => [normalizeKey(value), normalizeArabicKey(value)]))].filter(Boolean);
}
