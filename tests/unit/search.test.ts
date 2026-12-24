import { describe, expect, it } from "vitest";
import { analyzeFullName } from "@/lib/search/compound";
import { fuzzySearch } from "@/lib/search/fuzzy";
import { searchIndex } from "@/lib/search/index";
import { fixtureIndex } from "../fixtures/search-index";

describe("deterministic name search", () => {
  it.each(["Noor", "NUR", "নূর", "নুর", "نور", "نُور"])("maps %s to the same Noor record", (query) => {
    const result = searchIndex(query, fixtureIndex);
    expect(result[0]?.entry.id).toBe("noor-ar-001");
    expect(result[0]?.matchType).toBe("exact");
  });

  it("shows both candidates for a shared alias", () => {
    const result = searchIndex("Maya", fixtureIndex);
    expect(result.map((item) => item.entry.id).sort()).toEqual(["maya-bn-001", "maya-sa-001"]);
  });

  it("keeps reviewed transliteration mappings explicit", () => {
    const result = searchIndex("noor-latin", fixtureIndex, 8, {
      transliterationMappings: [{ id: "fixture-map", from: "noor-latin", to: "নূর", status: "reviewed", sourceId: "fixture-source" }],
    });
    expect(result[0]?.entry.id).toBe("noor-ar-001");
    expect(result[0]?.matchType).toBe("transliteration");
  });

  it("searches bilingual meaning fields", () => {
    expect(searchIndex("আলো", fixtureIndex)[0]?.entry.id).toBe("noor-ar-001");
    expect(searchIndex("light", fixtureIndex)[0]?.matchType).toBe("meaning");
  });

  it("lazy fuzzy matching returns a labelled suggestion for a typo", async () => {
    const result = await fuzzySearch("Noorx", fixtureIndex);
    expect(result[0]?.matchType).toBe("suggestion");
    expect(result[0]?.entry.id).toBe("noor-ar-001");
  });

  it("keeps a documented compound together and retains unknown input", () => {
    const result = analyzeFullName("Abdul Rahman Zaman", fixtureIndex);
    expect(result.map((part) => part.value)).toEqual(["Abdul Rahman", "Zaman"]);
    expect(result[0]?.compound).toBe(true);
    expect(result[1]?.state).toBe("unknown");
  });
});
