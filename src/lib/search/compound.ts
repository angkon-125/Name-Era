import type { SearchIndexEntry } from "./index";
import { searchIndex } from "./index";
import { normalizeKey } from "./normalize";

export type AnalysisPart = {
  value: string;
  state: "matched" | "ambiguous" | "unknown";
  candidates: SearchIndexEntry[];
  compound: boolean;
};

function exactCandidates(value: string, index: SearchIndexEntry[]) {
  return searchIndex(value, index, 20).filter((result) => result.matchType === "exact").map((result) => result.entry);
}

export function analyzeFullName(input: string, index: SearchIndexEntry[]): AnalysisPart[] {
  const normalized = input.normalize("NFC").trim().replace(/\s+/gu, " ");
  if (!normalized) return [];

  const whole = exactCandidates(normalized, index);
  if (whole.length > 0) {
    return [{ value: normalized, state: whole.length > 1 ? "ambiguous" : "matched", candidates: whole, compound: whole.some((entry) => entry.kind === "compound") }];
  }

  const tokens = normalized.split(" ");
  const parts: AnalysisPart[] = [];
  let cursor = 0;
  while (cursor < tokens.length) {
    let found: SearchIndexEntry[] = [];
    let consumed = 1;
    for (let end = tokens.length; end > cursor; end -= 1) {
      const candidate = tokens.slice(cursor, end).join(" ");
      const matches = exactCandidates(candidate, index);
      if (matches.length > 0) {
        found = matches;
        consumed = end - cursor;
        break;
      }
    }
    const value = tokens.slice(cursor, cursor + consumed).join(" ");
    if (found.length > 0) {
      const isCompound = found.some((entry) => entry.kind === "compound") || normalizeKey(value).includes(" ");
      parts.push({ value, state: found.length > 1 ? "ambiguous" : "matched", candidates: found, compound: isCompound });
    } else {
      parts.push({ value: tokens[cursor], state: "unknown", candidates: [], compound: false });
    }
    cursor += consumed;
  }
  return parts;
}
