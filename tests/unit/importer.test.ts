import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { validateDictionaryInputs } from "@/lib/data/importer";

const temporaryDirectories: string[] = [];

function syntheticSource(id: string) {
  return { claim: `Synthetic fixture ${id}`, url: `https://example.invalid/${id}`, locator: "fixture-only", bibliographyId: "fixture" };
}

function syntheticRecord(id: string, overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 2,
    id,
    slug: id,
    batchId: "fixture-batch",
    nativeSpelling: "テスト",
    bengaliSpelling: "পরীক্ষা",
    latinSpelling: "SharedFixture",
    language: "ja",
    script: "Hira",
    origin: ["Synthetic origin"],
    meanings: [{ bn: "পরীক্ষা অর্থ", en: "fixture meaning", sourceIds: [] }],
    alternativeSpellings: [],
    relatedIds: [],
    sources: [syntheticSource(id)],
    reviewStatus: "source-checked",
    ...overrides,
  };
}

async function writeBatch(value: unknown) {
  const directory = await mkdtemp(join(tmpdir(), "name-era-phase7-"));
  temporaryDirectories.push(directory);
  const file = join(directory, "batch.json");
  await writeFile(file, JSON.stringify(value), "utf8");
  return file;
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("read-only dictionary batch validation", () => {
  it("validates versioned multilingual batches without writing them", async () => {
    const input = await writeBatch([
      syntheticRecord("fixture-hira-001"),
      syntheticRecord("fixture-hang-001", { language: "ko", script: "Hang" }),
    ]);
    const summary = await validateDictionaryInputs([input]);
    expect(summary.ok).toBe(true);
    expect(summary.schemaVersions).toEqual({ "2": 2 });
    expect(summary.recordsForRuntime[0]?.language).toBe("ja");
    expect(summary.recordsForRuntime[1]?.script).toBe("Hang");
    expect(summary.aliasCollisions.map((item) => item.key)).toContain("sharedfixture");
  });

  it("reports duplicate identities, missing references and circular relationships", async () => {
    const input = await writeBatch([
      syntheticRecord("fixture-cycle-001", { relatedIds: ["fixture-cycle-002"] }),
      syntheticRecord("fixture-cycle-002", { slug: "fixture-cycle-002", relatedIds: ["fixture-cycle-001"] }),
      syntheticRecord("fixture-cycle-001", { slug: "fixture-duplicate-001", relatedIds: ["fixture-missing-001"] }),
    ]);
    const summary = await validateDictionaryInputs([input]);
    expect(summary.ok).toBe(false);
    expect(summary.duplicateIds).toEqual(["fixture-cycle-001"]);
    expect(summary.invalidRelationships.some((issue) => issue.message.includes("fixture-missing-001"))).toBe(true);
    expect(summary.circularRelationships.length).toBeGreaterThan(0);
  });

  it("detects missing paired meanings and missing sources", async () => {
    const input = await writeBatch([{ ...syntheticRecord("fixture-invalid-001"), meanings: [], sources: [] }]);
    const summary = await validateDictionaryInputs([input]);
    expect(summary.ok).toBe(false);
    expect(summary.missingTranslations.length).toBeGreaterThan(0);
    expect(summary.missingSources.length).toBeGreaterThan(0);
  });

  it("adapts the existing legacy dictionary without changing its contract", async () => {
    const summary = await validateDictionaryInputs([join(process.cwd(), "data", "names")]);
    expect(summary.ok).toBe(true);
    expect(summary.records).toBe(16);
    expect(summary.schemaVersions).toEqual({ "1": 16 });
    expect(summary.recordsForRuntime.every((record) => record.schemaVersion === 1)).toBe(true);
  });
});
