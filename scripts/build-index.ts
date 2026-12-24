import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_RECORDS } from "../src/lib/data/records";
import { getPublishedRecords } from "../src/lib/data/publication";
import { recordToIndexEntry } from "../src/lib/search/index";

async function main() {
  const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
  const publicDir = join(root, "public");
  const preview = process.env.NAME_ERA_PREVIEW === "1";
  const records = preview ? ALL_RECORDS.filter((record) => record.reviewStatus === "source-checked") : getPublishedRecords(ALL_RECORDS);
  const entries = records.map(recordToIndexEntry);

  await mkdir(publicDir, { recursive: true });
  const output = join(publicDir, preview ? "search-index.preview.json" : "search-index.json");
  await writeFile(
    output,
    JSON.stringify({ version: 2, dictionarySchemaVersion: 2, preview, publicationBlocked: !preview && records.length === 0, entries }, null, 2) + "\n",
    "utf8",
  );
  if (!preview) await rm(join(publicDir, "search-index.preview.json"), { force: true });

  console.log(`Wrote ${entries.length} ${preview ? "source-checked preview" : "public reviewed"} search records.`);
  if (!preview && entries.length === 0) console.warn("Public index is intentionally empty until human editorial review is recorded.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
