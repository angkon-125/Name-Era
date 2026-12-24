import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateDictionaryInputs } from "../src/lib/data/importer";

function inputPathsFromArgs() {
  const args = process.argv.slice(2);
  const inputs: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--input" && args[index + 1]) inputs.push(args[++index]);
  }
  if (inputs.length > 0) return inputs;
  const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
  return [join(root, "data", "names")];
}

async function main() {
  const summary = await validateDictionaryInputs(inputPathsFromArgs());
  if (process.argv.includes("--json")) {
    const { recordsForRuntime, ...report } = summary;
    void recordsForRuntime;
    console.log(JSON.stringify(report, null, 2));
    if (!summary.ok) process.exitCode = 1;
    return;
  }
  console.log(`Validated ${summary.validRecords} records across ${summary.files} JSON files.`);
  console.log(`Schema versions: ${JSON.stringify(summary.schemaVersions)}`);
  console.log(`Review states: ${JSON.stringify(summary.reviewCounts)}`);
  if (summary.aliasCollisions.length > 0) {
    console.warn(`Alias/form collisions are candidate lists (${summary.aliasCollisions.length} keys):`);
    for (const collision of summary.aliasCollisions) console.warn(`  ${collision.key} -> ${collision.recordIds.join(", ")}`);
  }
  if (summary.circularRelationships.length > 0) console.warn(`Circular relationships reported: ${summary.circularRelationships.length}`);
  if (summary.batchCompatibilityIssues.length > 0) console.warn(`Batch compatibility issues: ${summary.batchCompatibilityIssues.length}`);
  if (summary.reviewCounts["human-reviewed"] === 0) console.warn("Publication blocked: no human-reviewed records are present. Local source-checked preview remains available through npm run dev.");
  if (!summary.ok) {
    for (const issue of [...summary.errors, ...summary.missingTranslations, ...summary.missingSources, ...summary.invalidRelationships]) console.error(`${issue.file}${issue.recordIndex === undefined ? "" : `[${issue.recordIndex}]`}: ${issue.code}: ${issue.message}`);
    process.exitCode = 1;
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
