import type { FuseResult } from "fuse.js";
import type { SearchIndexEntry, SearchResult } from "./index";
import { searchIndex, type SearchLookup } from "./index";
import { normalizeKey } from "./normalize";
import type { TransliterationMapping } from "./transliteration";

type FuseLike = { search: (query: string, options: { limit: number }) => FuseResult<SearchIndexEntry>[] };
const fuseCache = new WeakMap<SearchIndexEntry[], Promise<FuseLike>>();

function cachedFuse(index: SearchIndexEntry[]) {
  const cached = fuseCache.get(index);
  if (cached) return cached;
  const created = import("fuse.js").then(({ default: Fuse }) => new Fuse(index, {
    keys: ["searchable"],
    threshold: 0.45,
    ignoreLocation: true,
    minMatchCharLength: 2,
    includeScore: true,
  }) as FuseLike);
  fuseCache.set(index, created);
  return created;
}

export async function fuzzySearch(query: string, index: SearchIndexEntry[], limit = 5, options: { transliterationMappings?: readonly TransliterationMapping[]; lookup?: SearchLookup } = {}): Promise<SearchResult[]> {
  if (normalizeKey(query).length < 2) return [];
  const exactOrPrefix = searchIndex(query, index, limit, options);
  if (exactOrPrefix.length > 0) return exactOrPrefix;
  const fuse = await cachedFuse(index);
  return (fuse.search(query, { limit }) as FuseResult<SearchIndexEntry>[])
    .filter((result) => (result.score ?? 1) <= 0.45)
    .map((result) => ({ entry: result.item, matchType: "suggestion" as const, score: 100 + (result.score ?? 0), matchedText: query }))
    .sort((a, b) => a.score - b.score || a.entry.id.localeCompare(b.entry.id));
}
