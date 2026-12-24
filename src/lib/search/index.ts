import type { NameRecord } from "../data/schema";
import { normalizeArabicKey, normalizeKey, uniqueNormalized } from "./normalize";
import { reviewedTransliterationTargets, type TransliterationMapping } from "./transliteration";

export type SearchIndexEntry = {
  id: string;
  slug: string;
  forms: NameRecord["forms"];
  aliases: NameRecord["aliases"];
  origin: NameRecord["origin"];
  kind: NameRecord["kind"];
  meaning: NameRecord["meaning"];
  tags: string[];
  usage: string[];
  searchable: string[];
  schemaVersion?: 1 | 2;
  batchId?: string;
  nativeSpelling?: string;
  bengaliSpelling?: string;
  latinSpelling?: string;
  language?: string;
  script?: string;
  alternativeSpellings?: string[];
};

export type SearchMatchType = "exact" | "transliteration" | "prefix" | "meaning" | "suggestion";

export type SearchResult = {
  entry: SearchIndexEntry;
  matchType: SearchMatchType;
  score: number;
  matchedText?: string;
};

type NormalizedName = { name: string; key: string; arabic: string };
type NormalizedMeaning = { key: string; arabic: string };
type LookupHit = { entry: SearchIndexEntry; matchedText: string };

export type SearchLookup = {
  entries: Array<{ entry: SearchIndexEntry; names: NormalizedName[]; meanings: NormalizedMeaning[] }>;
  exactNames: Map<string, LookupHit[]>;
  exactArabicNames: Map<string, LookupHit[]>;
  exactMeanings: Map<string, SearchIndexEntry[]>;
  exactArabicMeanings: Map<string, SearchIndexEntry[]>;
};

const lookupCache = new WeakMap<SearchIndexEntry[], SearchLookup>();

function addHit<T>(map: Map<string, T[]>, key: string, value: T) {
  if (!key) return;
  const values = map.get(key) ?? [];
  values.push(value);
  map.set(key, values);
}

export function prepareSearchIndex(index: SearchIndexEntry[]) {
  const cached = lookupCache.get(index);
  if (cached) return cached;
  const lookup: SearchLookup = {
    entries: [],
    exactNames: new Map(),
    exactArabicNames: new Map(),
    exactMeanings: new Map(),
    exactArabicMeanings: new Map(),
  };
  for (const entry of index) {
    const names = candidateNames(entry).map((name) => ({ name, key: normalizeKey(name, entry.language), arabic: normalizeArabicKey(name) }));
    const meanings = [...entry.meaning.bn, ...entry.meaning.en, ...entry.tags].map((value) => ({ key: normalizeKey(value, entry.language), arabic: normalizeArabicKey(value) }));
    lookup.entries.push({ entry, names, meanings });
    for (const name of names) {
      addHit(lookup.exactNames, name.key, { entry, matchedText: name.name });
      addHit(lookup.exactArabicNames, name.arabic, { entry, matchedText: name.name });
    }
    for (const meaning of meanings) {
      addHit(lookup.exactMeanings, meaning.key, entry);
      addHit(lookup.exactArabicMeanings, meaning.arabic, entry);
    }
  }
  lookupCache.set(index, lookup);
  return lookup;
}

function uniqueHits(hits: LookupHit[]) {
  const byId = new Map<string, LookupHit>();
  for (const hit of hits) if (!byId.has(hit.entry.id)) byId.set(hit.entry.id, hit);
  return [...byId.values()];
}

function uniqueEntries(entries: SearchIndexEntry[]) {
  const byId = new Map<string, SearchIndexEntry>();
  for (const entry of entries) if (!byId.has(entry.id)) byId.set(entry.id, entry);
  return [...byId.values()];
}

export function recordToIndexEntry(record: NameRecord): SearchIndexEntry {
  const formValues = Object.values(record.forms).filter((value): value is string => Boolean(value));
  const aliasValues = Object.values(record.aliases).flat();
  const alternativeValues = record.alternativeSpellings ?? [];
  const meaningValues = [...record.meaning.bn, ...record.meaning.en, ...record.tags];
  return {
    id: record.id,
    slug: record.slug,
    forms: record.forms,
    aliases: record.aliases,
    origin: record.origin,
    kind: record.kind,
    meaning: record.meaning,
    tags: record.tags,
    usage: record.usage,
    searchable: uniqueNormalized([...formValues, ...aliasValues, ...alternativeValues, record.nativeSpelling ?? "", ...meaningValues]),
    schemaVersion: record.schemaVersion,
    batchId: record.batchId,
    nativeSpelling: record.nativeSpelling,
    bengaliSpelling: record.bengaliSpelling,
    latinSpelling: record.latinSpelling,
    language: record.language,
    script: record.script,
    alternativeSpellings: alternativeValues,
  };
}

function candidateNames(entry: SearchIndexEntry) {
  return [...Object.values(entry.forms), ...Object.values(entry.aliases).flat(), entry.nativeSpelling, ...(entry.alternativeSpellings ?? [])].filter((value): value is string => Boolean(value));
}

export function searchIndex(query: string, index: SearchIndexEntry[], limit = 8, options: { transliterationMappings?: readonly TransliterationMapping[]; lookup?: SearchLookup } = {}): SearchResult[] {
  const trimmed = query.normalize("NFC").trim().replace(/\s+/gu, " ");
  if (!trimmed) return [];
  const key = normalizeKey(trimmed);
  const arabicKey = normalizeArabicKey(trimmed);
  const mappedQueries = reviewedTransliterationTargets(trimmed, options.transliterationMappings);
  const lookup = options.lookup ?? prepareSearchIndex(index);
  const exactNameHits = uniqueHits([...(lookup.exactNames.get(key) ?? []), ...(lookup.exactArabicNames.get(arabicKey) ?? [])]);
  const exactNameById = new Map(exactNameHits.map((hit) => [hit.entry.id, hit.matchedText]));
  const transliterationHits = uniqueHits(mappedQueries.flatMap((mapped) => [
    ...(lookup.exactNames.get(normalizeKey(mapped)) ?? []),
    ...(lookup.exactArabicNames.get(normalizeArabicKey(mapped)) ?? []),
  ]));
  const transliterationById = new Map(transliterationHits.map((hit) => [hit.entry.id, hit.matchedText]));
  const exactMeaningIds = new Set(uniqueEntries([...(lookup.exactMeanings.get(key) ?? []), ...(lookup.exactArabicMeanings.get(arabicKey) ?? [])]).map((entry) => entry.id));
  const results: SearchResult[] = [];

  for (const { entry, names, meanings } of lookup.entries) {
    const exactName = exactNameById.get(entry.id);
    const transliterationName = transliterationById.get(entry.id);
    const exactMeaning = exactMeaningIds.has(entry.id);
    const prefixName = names.find((item) => item.key.startsWith(key) || item.arabic.startsWith(arabicKey));
    const prefixMeaning = meanings.some((value) => value.key.startsWith(key));

    if (exactName) {
      results.push({ entry, matchType: "exact", score: 0, matchedText: exactName });
    } else if (transliterationName) {
      results.push({ entry, matchType: "transliteration", score: 5, matchedText: transliterationName });
    } else if (exactMeaning) {
      results.push({ entry, matchType: "meaning", score: 10, matchedText: trimmed });
    } else if (prefixName) {
      results.push({ entry, matchType: "prefix", score: 20 + Math.max(0, prefixName.key.length - key.length), matchedText: prefixName.name });
    } else if (prefixMeaning) {
      results.push({ entry, matchType: "meaning", score: 30, matchedText: trimmed });
    }
  }

  return results.sort((a, b) => a.score - b.score || a.entry.id.localeCompare(b.entry.id)).slice(0, limit);
}
