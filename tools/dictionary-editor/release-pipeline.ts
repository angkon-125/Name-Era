import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateDictionaryInputs, type DictionaryValidationSummary, type ValidationIssue } from "../../src/lib/data/importer";
import { toPublicDictionaryRecord } from "../../src/lib/data/publication";
import { approvedBatchEnvelopeSchema, EMPTY_RELEASE_MANIFEST, releaseManifestSchema, releasePathForVersion, type ReleaseDiff, type ReleaseManifest, type ReleaseManifestEntry } from "../../src/lib/data/release-manifest";
import { nameRecordSchema, type ParsedDictionaryRecord } from "../../src/lib/data/schema";
import { fingerprintRecord, readRawInputRecords } from "./editor-data";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const productionReleaseRoot = join(projectRoot, "data", "releases");
const approvedDirectoryName = "approved";
const genericReviewLabel = "Human editorial review (identity withheld)";
const privateKeys = new Set(["notes", "reviewer", "file", "sourcePath", "localPath", "machine", "recordSha256", "createdAt", "updatedAt", "decision", "correctionHistory"]);

export type ReleasePipelineReport = {
  readOnly: boolean;
  releaseVersion: string;
  inputPaths: string[];
  manifestPath: string;
  validForRelease: boolean;
  publicationBlocked: boolean;
  blockedReasons: string[];
  recordCount: number;
  recordIds: string[];
  batchIds: string[];
  contentSha256: string;
  fileSha256: string;
  diff: ReleaseDiff;
  approvalFingerprints: Record<string, string>;
  privacyIssues: string[];
  validation: {
    ok: boolean;
    files: number;
    schemaVersions: Record<string, number>;
    reviewCounts: DictionaryValidationSummary["reviewCounts"];
    duplicateIds: string[];
    duplicateSlugs: string[];
    missingTranslations: ValidationIssue[];
    missingSources: ValidationIssue[];
    invalidRelationships: ValidationIssue[];
    bibliographyIssues: ValidationIssue[];
    meaningSourceIssues: ValidationIssue[];
    approvalFingerprintIssues: ValidationIssue[];
    unapprovedRecords: string[];
    relatedCycles: string[][];
    componentDependencyCycles: string[][];
    reciprocalRelatedLinks: string[][];
    errors: ValidationIssue[];
    warnings: ValidationIssue[];
  };
};

export type ReleasePreparationResult = {
  report: ReleasePipelineReport;
  manifest: ReleaseManifest;
  entry: ReleaseManifestEntry;
  wroteFiles: boolean;
};

function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function issue(file: string, code: string, message: string): ValidationIssue {
  return { file, code, message };
}

function approvedFilePath(releaseRoot: string, version: string) {
  return join(resolve(releaseRoot), approvedDirectoryName, `${version}.json`);
}

function manifestFilePath(releaseRoot: string) {
  return join(resolve(releaseRoot), "manifest.json");
}

function assertInside(parent: string, child: string) {
  const parentPath = resolve(parent);
  const childPath = resolve(child);
  const relativePath = childPath.slice(parentPath.length).replaceAll("\\", "/");
  if (childPath !== parentPath && (!relativePath.startsWith("/") || relativePath.includes("../"))) throw new Error(`Release path escapes ${parentPath}`);
  return childPath;
}

function entryPath(releaseRoot: string, entry: ReleaseManifestEntry) {
  const fileName = basename(entry.path);
  if (entry.path !== `data/releases/approved/${fileName}`) throw new Error(`Manifest entry has an invalid path: ${entry.path}`);
  return assertInside(join(releaseRoot, approvedDirectoryName), join(releaseRoot, approvedDirectoryName, fileName));
}

export async function loadReleaseManifest(releaseRoot = productionReleaseRoot): Promise<ReleaseManifest> {
  try {
    const parsed = JSON.parse(await readFile(manifestFilePath(releaseRoot), "utf8")) as unknown;
    return releaseManifestSchema.parse(parsed);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return EMPTY_RELEASE_MANIFEST;
    throw new Error(`Unable to read release manifest: ${error instanceof Error ? error.message : "invalid manifest"}`);
  }
}

async function readReleaseRecords(releaseRoot: string, entry: ReleaseManifestEntry) {
  const filePath = entryPath(releaseRoot, entry);
  const envelope = approvedBatchEnvelopeSchema.parse(JSON.parse(await readFile(filePath, "utf8")) as unknown);
  return envelope.records;
}

export async function readActiveReleaseRecords(releaseRoot = productionReleaseRoot) {
  const manifest = await loadReleaseManifest(releaseRoot);
  if (!manifest.activeVersion) return [];
  const entry = manifest.releases.find((release) => release.version === manifest.activeVersion);
  if (!entry) throw new Error(`Active release ${manifest.activeVersion} is not listed in the manifest`);
  return readReleaseRecords(releaseRoot, entry);
}

export async function readReleaseVersionRecords(releaseRoot: string, version: string) {
  const manifest = await loadReleaseManifest(releaseRoot);
  const entry = manifest.releases.find((release) => release.version === version);
  if (!entry) throw new Error(`Release version ${version} is not listed in the manifest`);
  return readReleaseRecords(releaseRoot, entry);
}

async function bibliographyIds(path = join(projectRoot, "data", "sources", "bibliography.json")) {
  const value = JSON.parse(await readFile(path, "utf8")) as unknown;
  if (!Array.isArray(value)) throw new Error(`Bibliography must be an array: ${path}`);
  return new Set(value.flatMap((item) => item && typeof item === "object" && "id" in item && typeof item.id === "string" ? [item.id] : []));
}

function scanPrivateMetadata(value: unknown, path = "record"): string[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => scanPrivateMetadata(item, `${path}[${index}]`));
  if (!value || typeof value !== "object") return [];
  const issues: string[] = [];
  for (const [key, child] of Object.entries(value)) {
    const childPath = `${path}.${key}`;
    if (privateKeys.has(key)) issues.push(`${childPath} is private editorial metadata`);
    if (key === "reviewedBy" && child !== genericReviewLabel) issues.push(`${childPath} contains a reviewer identity`);
    issues.push(...scanPrivateMetadata(child, childPath));
  }
  return issues;
}

function publicRecordsFor(summary: DictionaryValidationSummary, rawRecords: Awaited<ReturnType<typeof readRawInputRecords>>) {
  const rawById = new Map(rawRecords.map((record) => [record.id, record.raw]));
  const approvedRuntime = summary.recordsForRuntime.filter((record) => record.reviewStatus === "human-reviewed" && Boolean(record.review));
  const publicIds = new Set(approvedRuntime.map((record) => record.id));
  const records = approvedRuntime.flatMap((runtime) => {
    const raw = rawById.get(runtime.id);
    if (!raw) return [];
    const parsed = nameRecordSchema.safeParse(raw);
    if (!parsed.success) return [];
    return [toPublicDictionaryRecord(parsed.data, publicIds)];
  }).sort((a, b) => a.id.localeCompare(b.id));
  return { records, publicIds, rawById };
}

function diffRecords(current: ParsedDictionaryRecord[], previous: ParsedDictionaryRecord[]): ReleaseDiff {
  const previousById = new Map(previous.map((record) => [record.id, fingerprintRecord(record)]));
  const currentById = new Map(current.map((record) => [record.id, fingerprintRecord(record)]));
  const added = [...currentById.keys()].filter((id) => !previousById.has(id)).sort();
  const removed = [...previousById.keys()].filter((id) => !currentById.has(id)).sort();
  const updated = [...currentById.keys()].filter((id) => previousById.has(id) && previousById.get(id) !== currentById.get(id)).sort();
  return { added, updated, removed };
}

function reportValidation(summary: DictionaryValidationSummary) {
  return {
    ok: summary.ok,
    files: summary.files,
    schemaVersions: summary.schemaVersions,
    reviewCounts: summary.reviewCounts,
    duplicateIds: summary.duplicateIds,
    duplicateSlugs: summary.duplicateSlugs,
    missingTranslations: summary.missingTranslations,
    missingSources: summary.missingSources,
    invalidRelationships: summary.invalidRelationships,
    bibliographyIssues: summary.bibliographyIssues,
    meaningSourceIssues: summary.meaningSourceIssues,
    approvalFingerprintIssues: summary.approvalFingerprintIssues,
    unapprovedRecords: summary.unapprovedRecords,
    relatedCycles: summary.relatedCycles,
    componentDependencyCycles: summary.componentDependencyCycles,
    reciprocalRelatedLinks: summary.reciprocalRelatedLinks,
    errors: summary.errors,
    warnings: summary.warnings,
  };
}

export async function validateProductionRelease(inputPaths: string[], releaseRoot = productionReleaseRoot, requestedVersion?: string): Promise<ReleasePipelineReport> {
  const knownBibliographyIds = await bibliographyIds();
  const summary = await validateDictionaryInputs(inputPaths, {
    bibliographyIds: knownBibliographyIds,
    requireKnownBibliography: true,
    requireMeaningSourceLinks: true,
    requirePairedMeanings: true,
    requireHumanReviewed: true,
  });
  const rawRecords = await readRawInputRecords(inputPaths);
  const { records, rawById } = publicRecordsFor(summary, rawRecords);
  const privacyIssues = records.flatMap((record) => scanPrivateMetadata(record));
  const publicRecordParseIssues: ValidationIssue[] = [];
  for (const record of records) {
    const parsed = nameRecordSchema.safeParse(record);
    if (!parsed.success) publicRecordParseIssues.push(issue("public-projection", "public-record-schema", `${record.id}: public projection is not valid`));
  }
  const previous = await readActiveReleaseRecords(releaseRoot);
  const contentSha256 = fingerprintRecord(records);
  const releaseVersion = requestedVersion?.trim() || `release-${contentSha256.slice(0, 12)}`;
  const fileText = JSON.stringify({ schemaVersion: 1, releaseVersion, records }, null, 2) + "\n";
  const fileSha256 = sha256(fileText);
  const approvalFingerprints = Object.fromEntries(summary.recordsForRuntime
    .filter((record) => record.reviewStatus === "human-reviewed" && record.review)
    .map((record) => [record.id, fingerprintRecord(rawById.get(record.id) ?? record)]).sort(([a], [b]) => a.localeCompare(b)));
  const blockedReasons: string[] = [];
  if (!summary.ok) blockedReasons.push("validation-errors");
  if (summary.unapprovedRecords.length > 0) blockedReasons.push("unapproved-records");
  if (privacyIssues.length > 0) blockedReasons.push("private-publication-metadata");
  if (publicRecordParseIssues.length > 0) blockedReasons.push("invalid-public-projection");
  if (records.length === 0) blockedReasons.push("empty-dictionary");
  const validationErrors = [...summary.errors, ...publicRecordParseIssues];
  const validForRelease = validationErrors.length === 0 && summary.missingTranslations.length === 0 && summary.missingSources.length === 0 && summary.invalidRelationships.length === 0 && summary.unapprovedRecords.length === 0 && privacyIssues.length === 0;
  return {
    readOnly: true,
    releaseVersion,
    inputPaths,
    manifestPath: manifestFilePath(releaseRoot),
    validForRelease,
    publicationBlocked: records.length === 0,
    blockedReasons,
    recordCount: records.length,
    recordIds: records.map((record) => record.id),
    batchIds: records.length > 0 ? [releaseVersion] : [],
    contentSha256,
    fileSha256,
    diff: diffRecords(records, previous),
    approvalFingerprints,
    privacyIssues,
    validation: { ...reportValidation(summary), errors: validationErrors },
  };
}

function entryFromReport(report: ReleasePipelineReport): ReleaseManifestEntry {
  return {
    version: report.releaseVersion,
    path: releasePathForVersion(report.releaseVersion),
    recordCount: report.recordCount,
    contentSha256: report.contentSha256,
    fileSha256: report.fileSha256,
    batchIds: report.batchIds,
    recordIds: report.recordIds,
    approvalFingerprints: report.approvalFingerprints,
    diff: report.diff,
  };
}

export async function prepareProductionRelease(options: { inputPaths: string[]; releaseRoot?: string; version?: string; confirmation?: string }): Promise<ReleasePreparationResult> {
  const releaseRoot = options.releaseRoot ?? productionReleaseRoot;
  const report = await validateProductionRelease(options.inputPaths, releaseRoot, options.version);
  const expectedConfirmation = `PREPARE ${report.releaseVersion}`;
  if (options.confirmation !== expectedConfirmation) throw new Error(`Explicit owner confirmation required: type ${expectedConfirmation}`);
  if (!report.validForRelease) throw new Error(`Release ${report.releaseVersion} is blocked: ${report.blockedReasons.join(", ") || "validation errors"}`);
  const entry = entryFromReport(report);
  const target = approvedFilePath(releaseRoot, report.releaseVersion);
  const manifest = await loadReleaseManifest(releaseRoot);
  let wroteFiles = false;
  try {
    const existing = await readFile(target, "utf8");
    if (sha256(existing) !== report.fileSha256) throw new Error(`Release version ${report.releaseVersion} already exists with different content; choose a new version`);
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) throw error;
    const rawRecords = await readRawInputRecords(options.inputPaths);
    const summary = await validateDictionaryInputs(options.inputPaths, { bibliographyIds: await bibliographyIds(), requireKnownBibliography: true, requireHumanReviewed: true });
    const { records } = publicRecordsFor(summary, rawRecords);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, `${JSON.stringify({ schemaVersion: 1, releaseVersion: report.releaseVersion, records }, null, 2)}\n`, "utf8");
    wroteFiles = true;
  }
  const nextManifest: ReleaseManifest = releaseManifestSchema.parse({
    schemaVersion: 1,
    activeVersion: report.releaseVersion,
    releases: [...manifest.releases.filter((item) => item.version !== report.releaseVersion), entry].sort((a, b) => a.version.localeCompare(b.version)),
  });
  const manifestText = `${JSON.stringify(nextManifest, null, 2)}\n`;
  const oldManifest = await readFile(manifestFilePath(releaseRoot), "utf8").catch(() => undefined);
  if (oldManifest !== manifestText) {
    await mkdir(releaseRoot, { recursive: true });
    await writeFile(manifestFilePath(releaseRoot), manifestText, "utf8");
    wroteFiles = true;
  }
  return { report: { ...report, readOnly: false }, manifest: nextManifest, entry, wroteFiles };
}

export async function rollbackProductionRelease(options: { releaseRoot?: string; version: string; confirmation?: string }) {
  const releaseRoot = options.releaseRoot ?? productionReleaseRoot;
  const manifest = await loadReleaseManifest(releaseRoot);
  const entry = manifest.releases.find((item) => item.version === options.version);
  if (!entry) throw new Error(`Release version ${options.version} does not exist`);
  if (options.confirmation !== `ROLLBACK ${options.version}`) throw new Error(`Explicit owner confirmation required: type ROLLBACK ${options.version}`);
  const nextManifest = { ...manifest, activeVersion: options.version };
  await writeFile(manifestFilePath(releaseRoot), `${JSON.stringify(nextManifest, null, 2)}\n`, "utf8");
  return { activeVersion: options.version, manifestPath: manifestFilePath(releaseRoot), note: "Only the local manifest pointer changed; no records were deleted or published." };
}

export async function verifyProductionRelease(releaseRoot = productionReleaseRoot) {
  const manifest = await loadReleaseManifest(releaseRoot);
  const errors: string[] = [];
  const verified: Array<{ version: string; recordCount: number; contentSha256: string }> = [];
  for (const entry of manifest.releases) {
    try {
      const filePath = entryPath(releaseRoot, entry);
      const fileText = await readFile(filePath, "utf8");
      if (sha256(fileText) !== entry.fileSha256) errors.push(`${entry.version}: file SHA-256 mismatch`);
      const envelope = approvedBatchEnvelopeSchema.parse(JSON.parse(fileText) as unknown);
      if (envelope.releaseVersion !== entry.version) errors.push(`${entry.version}: envelope version mismatch`);
      const ids = new Set<string>();
      const slugs = new Set<string>();
      for (const record of envelope.records) {
        if (record.reviewStatus !== "human-reviewed" || !record.review) errors.push(`${entry.version}/${record.id}: record is not approved`);
        if (ids.has(record.id)) errors.push(`${entry.version}: duplicate ID ${record.id}`);
        if (slugs.has(record.slug)) errors.push(`${entry.version}: duplicate slug ${record.slug}`);
        ids.add(record.id);
        slugs.add(record.slug);
        errors.push(...scanPrivateMetadata(record, `${entry.version}/${record.id}`));
        const componentValue = (record as unknown as { components?: unknown }).components;
        const componentIds = Array.isArray(componentValue) ? componentValue.filter((value): value is string => typeof value === "string") : [];
        for (const relatedId of [...record.relatedIds, ...componentIds]) if (!envelope.records.some((candidate) => candidate.id === relatedId)) errors.push(`${entry.version}/${record.id}: unpublished relationship ${relatedId} was not filtered`);
      }
      if (fingerprintRecord(envelope.records) !== entry.contentSha256) errors.push(`${entry.version}: content SHA-256 mismatch`);
      if (envelope.records.length !== entry.recordCount) errors.push(`${entry.version}: record count mismatch`);
      if (JSON.stringify([...ids].sort()) !== JSON.stringify([...entry.recordIds].sort())) errors.push(`${entry.version}: record ID manifest mismatch`);
      verified.push({ version: entry.version, recordCount: envelope.records.length, contentSha256: entry.contentSha256 });
    } catch (error) {
      errors.push(`${entry.version}: ${error instanceof Error ? error.message : "unable to verify release file"}`);
    }
  }
  if (manifest.activeVersion && !manifest.releases.some((entry) => entry.version === manifest.activeVersion)) errors.push(`Active version ${manifest.activeVersion} is not present in releases`);
  return {
    valid: errors.length === 0,
    publicationBlocked: !manifest.activeVersion || (manifest.releases.find((entry) => entry.version === manifest.activeVersion)?.recordCount ?? 0) === 0,
    activeVersion: manifest.activeVersion,
    releases: verified,
    errors,
    manifestPath: manifestFilePath(releaseRoot),
  };
}

export async function listReleaseHistory(releaseRoot = productionReleaseRoot) {
  const manifest = await loadReleaseManifest(releaseRoot);
  return { activeVersion: manifest.activeVersion, releases: manifest.releases, manifestPath: manifestFilePath(releaseRoot) };
}

function parseArgs(argv: string[]) {
  const [command = "validate", ...rest] = argv;
  const inputs: string[] = [];
  let version: string | undefined;
  let confirmation: string | undefined;
  let releaseRoot = process.env.NAME_ERA_PRODUCTION_RELEASE_ROOT ?? productionReleaseRoot;
  for (let index = 0; index < rest.length; index += 1) {
    const value = rest[index];
    if (value === "--input" && rest[index + 1]) inputs.push(rest[++index]);
    else if (value === "--version" && rest[index + 1]) version = rest[++index];
    else if (value === "--confirm" && rest[index + 1]) confirmation = rest[++index];
    else if (value === "--release-root" && rest[index + 1]) releaseRoot = rest[++index];
  }
  return { command, inputs: inputs.length > 0 ? inputs : [join(projectRoot, "data", "names")], version, confirmation, releaseRoot };
}

async function runCli() {
  const args = parseArgs(process.argv.slice(2));
  if (args.command === "validate" || args.command === "dry-run") {
    const report = await validateProductionRelease(args.inputs, args.releaseRoot, args.version);
    console.log(JSON.stringify(report, null, 2));
    if (!report.validForRelease) process.exitCode = 1;
    return;
  }
  if (args.command === "prepare") {
    const result = await prepareProductionRelease({ inputPaths: args.inputs, releaseRoot: args.releaseRoot, version: args.version, confirmation: args.confirmation });
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  if (args.command === "verify") {
    const result = await verifyProductionRelease(args.releaseRoot);
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exitCode = 1;
    return;
  }
  if (args.command === "list") {
    console.log(JSON.stringify(await listReleaseHistory(args.releaseRoot), null, 2));
    return;
  }
  if (args.command === "rollback") {
    if (!args.version) throw new Error("Rollback requires --version");
    console.log(JSON.stringify(await rollbackProductionRelease({ releaseRoot: args.releaseRoot, version: args.version, confirmation: args.confirmation }), null, 2));
    return;
  }
  throw new Error(`Unknown release command: ${args.command}`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  runCli().catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
}
