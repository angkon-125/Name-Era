import type { SearchIndexEntry } from "./index";

type SearchIndexPayload = { version: number; dictionarySchemaVersion?: number; preview: boolean; publicationBlocked: boolean; entries: SearchIndexEntry[] };
let indexPromise: Promise<SearchIndexEntry[]> | null = null;

export function loadSearchIndex() {
  if (!indexPromise) {
    const endpoint = process.env.NODE_ENV === "development" ? "/search-index.preview.json" : "/search-index.json";
    indexPromise = fetch(endpoint, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Search index unavailable");
        const payload = (await response.json()) as SearchIndexPayload;
        return Array.isArray(payload.entries) ? payload.entries : [];
      })
      .catch((error) => {
        indexPromise = null;
        throw error;
      });
  }
  return indexPromise;
}
