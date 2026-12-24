import { gzipSync } from "node:zlib";
import { performance } from "node:perf_hooks";
import { fuzzySearch } from "../src/lib/search/fuzzy";
import { prepareSearchIndex, searchIndex, type SearchIndexEntry } from "../src/lib/search/index";

const SIZES = [100, 1_000, 5_000, 10_000, 25_000, 50_000, 100_000];
const FUZZY_LIMIT = 10_000;

function syntheticEntry(index: number): SearchIndexEntry {
  const suffix = String(index).padStart(6, "0");
  return {
    id: `fixture-${suffix}`,
    slug: `fixture-${suffix}`,
    forms: { bn: `পরীক্ষা${suffix}`, en: `Specimen${suffix}`, original: `テスト${suffix}` },
    aliases: { bn: [], en: [`Sample${suffix}`], ar: [], fa: [], original: [] },
    origin: ["Synthetic fixture"],
    kind: "single",
    meaning: { bn: [`অর্থ${suffix}`], en: [`meaning${suffix}`] },
    tags: [`tag-${suffix}`],
    usage: ["benchmark-fixture"],
    searchable: [`পরীক্ষা${suffix}`, `specimen${suffix}`, `sample${suffix}`, `テスト${suffix}`, `অর্থ${suffix}`, `meaning${suffix}`, `tag-${suffix}`],
    schemaVersion: 2,
    batchId: "benchmark-fixtures",
    nativeSpelling: `テスト${suffix}`,
    bengaliSpelling: `পরীক্ষা${suffix}`,
    latinSpelling: `Specimen${suffix}`,
    language: "ja",
    script: "Kana",
    alternativeSpellings: [`Sample${suffix}`],
  };
}

function timed<T>(callback: () => T) {
  const before = process.memoryUsage().heapUsed;
  const start = performance.now();
  const value = callback();
  const milliseconds = performance.now() - start;
  const after = process.memoryUsage().heapUsed;
  return { value, milliseconds, heapDeltaBytes: Math.max(0, after - before) };
}

async function main() {
  const rows = [];
  for (const size of SIZES) {
    const generated = timed(() => Array.from({ length: size }, (_, index) => syntheticEntry(index)));
    const serialized = timed(() => JSON.stringify(generated.value));
    const compressed = gzipSync(Buffer.from(serialized.value)).length;
    const lookup = timed(() => prepareSearchIndex(generated.value));
    const exactCold = timed(() => searchIndex(`Specimen${String(size - 1).padStart(6, "0")}`, generated.value, 5, { lookup: lookup.value }));
    const exactWarm = timed(() => searchIndex(`Specimen${String(Math.max(0, size - 2)).padStart(6, "0")}`, generated.value, 5, { lookup: lookup.value }));
    const reverseMeaning = timed(() => searchIndex(`meaning${String(size - 1).padStart(6, "0")}`, generated.value, 5, { lookup: lookup.value }));
    let fuzzy: { milliseconds: number; heapDeltaBytes: number; results: number } | null = null;
    let fuzzyNote = "measured";
    if (size <= FUZZY_LIMIT) {
      const result = await (async () => {
        const before = process.memoryUsage().heapUsed;
        const start = performance.now();
        const values = await fuzzySearch(`Specimen${String(Math.floor(size / 2)).padStart(6, "0")}x`, generated.value, 5);
        return { milliseconds: performance.now() - start, heapDeltaBytes: Math.max(0, process.memoryUsage().heapUsed - before), results: values.length };
      })();
      fuzzy = result;
    } else fuzzyNote = `not run above ${FUZZY_LIMIT.toLocaleString()} records (resource guard)`;
    rows.push({
      records: size,
      indexGenerationMs: Number(generated.milliseconds.toFixed(3)),
      lookupBuildMs: Number(lookup.milliseconds.toFixed(3)),
      serializedBytes: Buffer.byteLength(serialized.value),
      gzipBytes: compressed,
      heapDeltaBytes: generated.heapDeltaBytes,
      exactColdMs: Number(exactCold.milliseconds.toFixed(3)),
      exactWarmMs: Number(exactWarm.milliseconds.toFixed(3)),
      exactResults: exactCold.value.length,
      reverseMeaningMs: Number(reverseMeaning.milliseconds.toFixed(3)),
      reverseMeaningResults: reverseMeaning.value.length,
      fuzzy,
      fuzzyNote,
    });
  }
  console.log(JSON.stringify({ generatedOnly: true, resourceGuard: `fuzzy benchmarks stop at ${FUZZY_LIMIT} records`, rows }, null, 2));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
