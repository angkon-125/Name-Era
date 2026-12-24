import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateDictionaryInputs } from "../../src/lib/data/importer";
import { fingerprintRecord, readRawInputRecords } from "./editor-data";

const projectRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const defaultReleaseRoot = join(projectRoot, "tools", "dictionary-editor", ".local", "releases");

type Args = {
  inputs: string[];
  dryRun: boolean;
  apply: boolean;
  version?: string;
  rollback?: string;
  list: boolean;
  releaseRoot: string;
};

function parseArgs(argv: string[]): Args {
  const args: Args = { inputs: [], dryRun: false, apply: false, list: false, releaseRoot: process.env.NAME_ERA_RELEASE_ROOT ?? defaultReleaseRoot };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--input" && argv[index + 1]) args.inputs.push(argv[++index]);
    else if (value === "--version" && argv[index + 1]) args.version = argv[++index];
    else if (value === "--rollback" && argv[index + 1]) args.rollback = argv[++index];
    else if (value === "--release-root" && argv[index + 1]) args.releaseRoot = argv[++index];
    else if (value === "--dry-run") args.dryRun = true;
    else if (value === "--apply") args.apply = true;
    else if (value === "--list") args.list = true;
  }
  return args;
}

function errorMessage(issue: { file: string; recordIndex?: number; code: string; message: string }) {
  return `${issue.file}${issue.recordIndex === undefined ? "" : `[${issue.recordIndex}]`}: ${issue.code}: ${issue.message}`;
}

async function listVersions(releaseRoot: string) {
  try {
    const entries = await readdir(releaseRoot, { withFileTypes: true });
    return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".json")).map((entry) => entry.name.replace(/\.json$/u, "")).sort();
  } catch {
    return [];
  }
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  if (args.list) {
    console.log(JSON.stringify({ releaseRoot: resolve(args.releaseRoot), versions: await listVersions(resolve(args.releaseRoot)) }, null, 2));
    return;
  }

  if (args.rollback) {
    const releaseRoot = resolve(args.releaseRoot);
    const snapshot = join(releaseRoot, `${args.rollback}.json`);
    try {
      await readFile(snapshot, "utf8");
    } catch {
      throw new Error(`Cannot roll back: release version ${args.rollback} does not exist under ${releaseRoot}`);
    }
    await mkdir(releaseRoot, { recursive: true });
    await writeFile(join(releaseRoot, "active.json"), `${JSON.stringify({ activeVersion: args.rollback, source: snapshot, rolledBackLocally: true }, null, 2)}\n`, "utf8");
    console.log(`Rolled the local release pointer back to ${args.rollback}. No public data changed.`);
    return;
  }

  const inputs = args.inputs.length > 0 ? args.inputs : [join(projectRoot, "data", "names")];
  const summary = await validateDictionaryInputs(inputs);
  const releaseIssues = [...summary.errors, ...summary.missingTranslations, ...summary.missingSources, ...summary.invalidRelationships];
  const records = await readRawInputRecords(inputs);
  const nonReviewed = summary.recordsForRuntime.filter((record) => record.reviewStatus !== "human-reviewed").map((record) => record.id);
  const duplicateIds = summary.duplicateIds;
  const duplicateSlugs = summary.duplicateSlugs;
  const contentSha256 = fingerprintRecord(records.map((record) => record.raw));
  const version = args.version?.trim() || `release-${contentSha256.slice(0, 12)}`;
  const report = {
    readOnly: !args.apply,
    releaseVersion: version,
    inputs,
    files: summary.files,
    records: summary.validRecords,
    contentSha256,
    schemaVersions: summary.schemaVersions,
    reviewCounts: summary.reviewCounts,
    duplicateIds,
    duplicateSlugs,
    nonReviewedIds: nonReviewed,
    aliasCollisions: summary.aliasCollisions,
    circularRelationships: summary.circularRelationships,
    validForRelease: summary.ok && nonReviewed.length === 0 && duplicateIds.length === 0 && duplicateSlugs.length === 0,
    note: "Release tooling writes only to the local editorial release workspace; it never publishes application records.",
  };
  console.log(JSON.stringify(report, null, 2));
  if (releaseIssues.length > 0) for (const issue of releaseIssues) console.error(errorMessage(issue));
  if (!report.validForRelease) {
    if (nonReviewed.length > 0) console.error(`Release blocked: ${nonReviewed.length} record(s) are not human-reviewed.`);
    if (args.apply) throw new Error("Refusing to write an invalid or unapproved release");
    process.exitCode = 1;
    return;
  }
  if (!args.apply) {
    console.log("Dry run complete. No release snapshot or active pointer was written.");
    return;
  }
  const releaseRoot = resolve(args.releaseRoot);
  await mkdir(releaseRoot, { recursive: true });
  const snapshot = { ...report, records: records.map((record) => record.raw) };
  await writeFile(join(releaseRoot, `${version}.json`), `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  await writeFile(join(releaseRoot, "active.json"), `${JSON.stringify({ activeVersion: version, source: join(releaseRoot, `${version}.json`), activatedLocally: true }, null, 2)}\n`, "utf8");
  console.log(`Saved local release ${version}. Production data and source records were not changed.`);
}

run().catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
