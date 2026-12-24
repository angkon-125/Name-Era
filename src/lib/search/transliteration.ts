import { normalizeArabicKey, normalizeKey } from "./normalize";

export type TransliterationMapping = {
  id: string;
  from: string;
  to: string;
  language?: string;
  script?: string;
  status: "reviewed";
  sourceId: string;
};

export const DEFAULT_TRANSLITERATION_MAPPINGS: readonly TransliterationMapping[] = [];

export function reviewedTransliterationTargets(query: string, mappings: readonly TransliterationMapping[] = DEFAULT_TRANSLITERATION_MAPPINGS) {
  const queryKey = normalizeKey(query);
  const arabicQueryKey = normalizeArabicKey(query);
  return mappings
    .filter((mapping) => mapping.status === "reviewed")
    .filter((mapping) => normalizeKey(mapping.from) === queryKey || normalizeArabicKey(mapping.from) === arabicQueryKey)
    .map((mapping) => mapping.to)
    .filter((value, index, values) => values.indexOf(value) === index);
}
