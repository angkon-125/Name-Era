import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { basename, extname, join, resolve } from "node:path";
import { adaptDictionaryRecord } from "./adapter";
import {
  CURRENT_DICTIONARY_SCHEMA_VERSION,
  LEGACY_DICTIONARY_SCHEMA_VERSION,
  legacyNameRecordSchema,
  nameRecordSchema,
  versionedNameRecordSchema,
  type NameRecord,
  type ParsedDictionaryRecord,
} from "./schema";
import { normalizeKey } from "../search/normalize";

export type ValidationIssue = {
  file: string;
  recordIndex?: number;
  code: string;
  message: string;
};

export type AliasCollision = {
  key: string;
  recordIds: string[];
};

export type DictionaryValidationSummary = {
  readOnly: true;
  ok: boolean;
  inputs: string[];
  files: number;
  records: number;
  validRecords: number;
  schemaVersions: Record<string, number>;
  reviewCounts: Record<"draft" | "source-checked" | "human-reviewed", number>;
  duplicateIds: string[];
  duplicateSlugs: string[];
  aliasCollisions: AliasCollision[];
  missingTranslations: ValidationIssue[];
  missingSources: ValidationIssue[];
  invalidRelationships: ValidationIssue[];
  circularRelationships: string[][];
  batchCompatibilityIssues: ValidationIssue[];
  bibliographyIssues: ValidationIssue[];
  meaningSourceIssues: ValidationIssue[];
  approvalFingerprintIssues: ValidationIssue[];
  unapprovedRecords: string[];
  relatedCycles: string[][];
  componentDependencyCycles: string[][];
  reciprocalRelatedLinks: string[][];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  recordsForRuntime: NameRecord[];
};

export type DictionaryValidationOptions = {
  bibliographyIds?: ReadonlySet<string>;
  requireKnownBibliography?: boolean;
  requireMeaningSourceLinks?: boolean;
  requirePairedMeanings?: boolean;
  requireHumanReviewed?: boolean;
  requireApprovalFingerprints?: boolean;
};

type BatchPayload = {
  records: unknown[];
  batchId: string;
  schemaVersion?: number;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function payloadFor(value: unknown, filePath: string): BatchPayload {
  if (Array.isArray(value)) return { records: value, batchId: basename(filePath, extname(filePath)) };
  if (isObject(value) && Array.isArray(value.records)) {
    return {
      records: value.records,
      batchId: typeof value.batchId === "string" && value.batchId.trim() ? value.batchId : basename(filePath, extname(filePath)),
      schemaVersion: typeof value.schemaVersion === "number" ? value.schemaVersion : undefined,
    };
  }
  if (isObject(value) && Array.isArray(value.entries)) {
    return {
      records: value.entries,
      batchId: typeof value.batchId === "string" && value.batchId.trim() ? value.batchId : basename(filePath, extname(filePath)),
      schemaVersion: typeof value.schemaVersion === "number" ? value.schemaVersion : undefined,
    };
  }
  throw new Error("JSON batch must be an array or an object containing a records/entries array");
}

async function collectJsonFiles(inputPath: string): Promise<string[]> {
  const resolved = resolve(inputPath);
  const details = await stat(resolved);
  if (details.isFile()) return extname(resolved).toLocaleLowerCase() === ".json" ? [resolved] : [];
  if (!details.isDirectory()) return [];
  const output: string[] = [];
  async function walk(directory: string) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const child = join(directory, entry.name);
      if (entry.isDirectory()) await walk(child);
      else if (entry.isFile() && extname(entry.name).toLocaleLowerCase() === ".json") output.push(child);
    }
  }
  await walk(resolved);
  return output;
}

function errorMessage(error: { issues?: Array<{ path: (string | number)[]; message: string }> }) {
  return error.issues?.map((issue) => `${issue.path.join(".") || "record"}: ${issue.message}`).join("; ") ?? "Schema validation failed";
}

function addMissingFieldIssues(file: string, recordIndex: number, raw: unknown, translationIssues: ValidationIssue[], sourceIssues: ValidationIssue[]) {
  if (!isObject(raw)) return;
  const version = raw.schemaVersion;
  if (version === CURRENT_DICTIONARY_SCHEMA_VERSION) {
    const meanings = raw.meanings;
    if (!Array.isArray(meanings) || meanings.length === 0 || meanings.some((sense) => !isObject(sense) || typeof sense.bn !== "string" || typeof sense.en !== "string")) {
      translationIssues.push({ file, recordIndex, code: "missing-translation", message: "Version 2 records need paired Bengali and English meaning senses" });
    }
  } else if (!isObject(raw.meaning) || !Array.isArray(raw.meaning.bn) || !Array.isArray(raw.meaning.en) || raw.meaning.bn.length === 0 || raw.meaning.en.length === 0) {
    translationIssues.push({ file, recordIndex, code: "missing-translation", message: "Legacy records need Bengali and English meaning arrays" });
  }
  if (!Array.isArray(raw.sources) || raw.sources.length === 0) {
    sourceIssues.push({ file, recordIndex, code: "missing-source", message: "Every record needs at least one source reference" });
  }
}

function candidateValues(record: NameRecord) {
  return [
    ...Object.values(record.forms),
    ...Object.values(record.aliases).flat(),
    record.nativeSpelling,
    record.bengaliSpelling,
    record.latinSpelling,
    ...record.alternativeSpellings,
  ].filter((value): value is string => Boolean(value));
}

function findCycles(records: NameRecord[], relationship: (record: NameRecord) => string[]) {
  const edges = new Map<string, string[]>();
  for (const record of records) if (!edges.has(record.id)) edges.set(record.id, relationship(record));
  const cycles = new Map<string, string[]>();
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];

  function visit(id: string) {
    if (visiting.has(id)) {
      const start = stack.indexOf(id);
      const nodes = stack.slice(start);
      const rotations = nodes.map((_, index) => [...nodes.slice(index), ...nodes.slice(0, index)]);
      const best = rotations.sort((a, b) => a.join("/").localeCompare(b.join("/")))[0];
      cycles.set(best.join("/"), [...best, best[0]]);
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    stack.push(id);
    for (const relatedId of edges.get(id) ?? []) if (edges.has(relatedId)) visit(relatedId);
    stack.pop();
    visiting.delete(id);
    visited.add(id);
  }

  for (const record of records) visit(record.id);
  return [...cycles.values()];
}

function findCircularRelationships(records: NameRecord[]) {
  return findCycles(records, (record) => [...record.relatedIds, ...(record.components ?? [])]);
}

function findReciprocalRelatedLinks(records: NameRecord[]) {
  const byId = new Map(records.map((record) => [record.id, record]));
  const links: string[][] = [];
  for (const record of records) {
    for (const relatedId of record.relatedIds) {
      const related = byId.get(relatedId);
      if (related?.relatedIds.includes(record.id) && record.id.localeCompare(relatedId) < 0) links.push([record.id, relatedId]);
    }
  }
  return links.sort((a, b) => a.join("/").localeCompare(b.join("/")));
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (isObject(value)) return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalize(value[key])]));
  return value;
}

function fingerprint(value: unknown) {
  return createHash("sha256").update(JSON.stringify(canonicalize(value))).digest("hex");
}

function declaredApprovalFingerprint(raw: unknown) {
  if (!isObject(raw)) return undefined;
  const value = raw.editorialApprovalFingerprint ?? raw.approvalFingerprint;
  return typeof value === "string" ? value : undefined;
}

function actualApprovalFingerprint(raw: unknown) {
  if (!isObject(raw)) return fingerprint(raw);
  const copy = { ...raw };
  delete copy.editorialApprovalFingerprint;
  delete copy.approvalFingerprint;
  return fingerprint(copy);
}

export async function validateDictionaryInputs(inputPaths: string[], options: DictionaryValidationOptions = {}): Promise<DictionaryValidationSummary> {
  const files = (await Promise.all(inputPaths.map(collectJsonFiles))).flat().sort();
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const missingTranslations: ValidationIssue[] = [];
  const missingSources: ValidationIssue[] = [];
  const invalidRelationships: ValidationIssue[] = [];
  const batchCompatibilityIssues: ValidationIssue[] = [];
  const bibliographyIssues: ValidationIssue[] = [];
  const meaningSourceIssues: ValidationIssue[] = [];
  const approvalFingerprintIssues: ValidationIssue[] = [];
  const parsedRecords: Array<{ file: string; index: number; parsed: ParsedDictionaryRecord; runtime: NameRecord; batchId: string }> = [];
  const schemaVersions: Record<string, number> = {};

  if (files.length === 0) errors.push({ file: inputPaths.join(", "), code: "no-json-input", message: "No JSON input files were found" });

  for (const file of files) {
    let payload: BatchPayload;
    try {
      payload = payloadFor(JSON.parse(await readFile(file, "utf8")) as unknown, file);
    } catch (error) {
      errors.push({ file, code: "invalid-json-batch", message: error instanceof Error ? error.message : "Unable to read JSON batch" });
      continue;
    }
    const batchVersions = new Set<number>();
    for (const [recordIndex, raw] of payload.records.entries()) {
      addMissingFieldIssues(file, recordIndex, raw, missingTranslations, missingSources);
      const rawVersion = isObject(raw) && typeof raw.schemaVersion === "number" ? raw.schemaVersion : payload.schemaVersion;
      if (rawVersion !== undefined && rawVersion !== LEGACY_DICTIONARY_SCHEMA_VERSION && rawVersion !== CURRENT_DICTIONARY_SCHEMA_VERSION) {
        errors.push({ file, recordIndex, code: "unsupported-schema-version", message: `Unsupported dictionary schema version ${rawVersion}` });
        continue;
      }
      const schema = rawVersion === CURRENT_DICTIONARY_SCHEMA_VERSION ? versionedNameRecordSchema : rawVersion === LEGACY_DICTIONARY_SCHEMA_VERSION ? legacyNameRecordSchema : nameRecordSchema;
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        errors.push({ file, recordIndex, code: "record-schema", message: errorMessage(parsed.error) });
        continue;
      }
      const parsedRecord = parsed.data as ParsedDictionaryRecord;
      const runtime = adaptDictionaryRecord(parsedRecord, `legacy:${payload.batchId}`);
      const version = runtime.schemaVersion;
      batchVersions.add(version);
      schemaVersions[String(version)] = (schemaVersions[String(version)] ?? 0) + 1;
      parsedRecords.push({ file, index: recordIndex, parsed: parsedRecord, runtime, batchId: payload.batchId });
      if (runtime.sources.length === 0) missingSources.push({ file, recordIndex, code: "missing-source", message: "Every record needs at least one source reference" });
      if (options.requirePairedMeanings && runtime.schemaVersion === LEGACY_DICTIONARY_SCHEMA_VERSION && runtime.meaning.bn.length !== runtime.meaning.en.length) {
        missingTranslations.push({ file, recordIndex, code: "unpaired-meaning", message: `${runtime.id} needs paired Bengali and English meaning arrays` });
      }

      if (options.requireKnownBibliography) {
        for (const source of runtime.sources) {
          if (!options.bibliographyIds?.has(source.bibliographyId)) {
            bibliographyIssues.push({ file, recordIndex, code: "invalid-bibliography-reference", message: `${runtime.id} references unknown bibliography ID ${source.bibliographyId}` });
          }
        }
      }

      if (runtime.schemaVersion === CURRENT_DICTIONARY_SCHEMA_VERSION && runtime.meanings) {
        const sourceIds = new Set(runtime.sources.map((source) => source.sourceId).filter((sourceId): sourceId is string => Boolean(sourceId)));
        for (const [senseIndex, sense] of runtime.meanings.entries()) {
          if (options.requireMeaningSourceLinks && sense.sourceIds.length === 0) {
            meaningSourceIssues.push({ file, recordIndex, code: "missing-meaning-source-link", message: `${runtime.id} meaning ${senseIndex} has no source ID` });
          }
          for (const sourceId of sense.sourceIds) {
            if (!sourceIds.has(sourceId)) meaningSourceIssues.push({ file, recordIndex, code: "invalid-meaning-source-link", message: `${runtime.id} meaning ${senseIndex} references missing source ID ${sourceId}` });
          }
        }
      }

      const declaredFingerprint = declaredApprovalFingerprint(raw);
      if (declaredFingerprint && declaredFingerprint !== actualApprovalFingerprint(raw)) {
        approvalFingerprintIssues.push({ file, recordIndex, code: "approval-fingerprint-mismatch", message: `${runtime.id} has an approval fingerprint that does not match its content` });
      }
    }
    if (batchVersions.size > 1) batchCompatibilityIssues.push({ file, code: "mixed-schema-batch", message: "A single JSON batch contains more than one schema version" });
  }

  const records = parsedRecords.map((item) => item.runtime);
  const ids = new Map<string, string[]>();
  const slugs = new Map<string, string[]>();
  for (const item of parsedRecords) {
    const idFiles = ids.get(item.runtime.id) ?? [];
    idFiles.push(item.file);
    ids.set(item.runtime.id, idFiles);
    const slugFiles = slugs.get(item.runtime.slug) ?? [];
    slugFiles.push(item.file);
    slugs.set(item.runtime.slug, slugFiles);
  }
  const duplicateIds = [...ids.entries()].filter(([, owners]) => owners.length > 1).map(([id]) => id).sort();
  const duplicateSlugs = [...slugs.entries()].filter(([, owners]) => owners.length > 1).map(([slug]) => slug).sort();
  for (const id of duplicateIds) errors.push({ file: ids.get(id)?.join(", ") ?? "", code: "duplicate-id", message: `Duplicate ID: ${id}` });
  for (const slug of duplicateSlugs) errors.push({ file: slugs.get(slug)?.join(", ") ?? "", code: "duplicate-slug", message: `Duplicate slug: ${slug}` });

  const knownIds = new Set(records.map((record) => record.id));
  for (const item of parsedRecords) {
    for (const relatedId of [...item.runtime.relatedIds, ...(item.runtime.components ?? [])]) {
      if (!knownIds.has(relatedId)) invalidRelationships.push({ file: item.file, recordIndex: item.index, code: "invalid-relationship", message: `${item.runtime.id} references missing record ${relatedId}` });
    }
    for (const source of item.runtime.sources) {
      try {
        if (new URL(source.url).protocol !== "https:") errors.push({ file: item.file, recordIndex: item.index, code: "non-https-source", message: `${item.runtime.id} has a non-HTTPS source` });
      } catch {
        errors.push({ file: item.file, recordIndex: item.index, code: "invalid-source-url", message: `${item.runtime.id} has an invalid source URL` });
      }
    }
  }

  const collisionOwners = new Map<string, Set<string>>();
  for (const record of records) {
    for (const value of candidateValues(record)) {
      const key = normalizeKey(value);
      const owners = collisionOwners.get(key) ?? new Set<string>();
      owners.add(record.id);
      collisionOwners.set(key, owners);
    }
  }
  const aliasCollisions = [...collisionOwners.entries()]
    .filter(([, owners]) => owners.size > 1)
    .map(([key, owners]) => ({ key, recordIds: [...owners].sort() }))
    .sort((a, b) => a.key.localeCompare(b.key));
  for (const collision of aliasCollisions) warnings.push({ file: inputPaths.join(", "), code: "alias-collision", message: `${collision.key} -> ${collision.recordIds.join(", ")}` });

  const batchIdentity = new Map<string, { id: string; slug: string }[]>();
  for (const item of parsedRecords) {
    const identities = batchIdentity.get(item.batchId) ?? [];
    identities.push({ id: item.runtime.id, slug: item.runtime.slug });
    batchIdentity.set(item.batchId, identities);
  }
  for (const [batchId, identities] of batchIdentity) {
    const batchIds = new Set(identities.map((item) => item.id));
    const batchSlugs = new Set(identities.map((item) => item.slug));
    if (batchIds.size !== identities.length || batchSlugs.size !== identities.length) batchCompatibilityIssues.push({ file: batchId, code: "batch-identity-conflict", message: "A batch contains repeated IDs or slugs" });
  }

  const reviewCounts = { draft: 0, "source-checked": 0, "human-reviewed": 0 } as Record<"draft" | "source-checked" | "human-reviewed", number>;
  for (const record of records) reviewCounts[record.reviewStatus] += 1;
  const relatedCycles = findCycles(records, (record) => record.relatedIds);
  const componentDependencyCycles = findCycles(records, (record) => record.components ?? []);
  const reciprocalRelatedLinks = findReciprocalRelatedLinks(records);
  const circularRelationships = findCircularRelationships(records);
  for (const cycle of circularRelationships) warnings.push({ file: inputPaths.join(", "), code: "circular-relationship", message: cycle.join(" -> ") });
  for (const cycle of componentDependencyCycles) errors.push({ file: inputPaths.join(", "), code: "component-dependency-cycle", message: cycle.join(" -> ") });
  for (const issue of bibliographyIssues) errors.push(issue);
  for (const issue of meaningSourceIssues) if (options.requireMeaningSourceLinks) errors.push(issue);
  for (const issue of approvalFingerprintIssues) errors.push(issue);

  const unapprovedRecords = records.filter((record) => record.reviewStatus !== "human-reviewed" || !record.review).map((record) => record.id).sort();
  if (options.requireHumanReviewed) for (const id of unapprovedRecords) errors.push({ file: inputPaths.join(", "), code: "unapproved-record", message: `${id} is not human-reviewed with complete review metadata` });

  return {
    readOnly: true,
    ok: errors.length === 0 && missingTranslations.length === 0 && missingSources.length === 0 && invalidRelationships.length === 0,
    inputs: inputPaths,
    files: files.length,
    records: parsedRecords.length,
    validRecords: records.length,
    schemaVersions,
    reviewCounts,
    duplicateIds,
    duplicateSlugs,
    aliasCollisions,
    missingTranslations,
    missingSources,
    invalidRelationships,
    circularRelationships,
    batchCompatibilityIssues,
    bibliographyIssues,
    meaningSourceIssues,
    approvalFingerprintIssues,
    unapprovedRecords,
    relatedCycles,
    componentDependencyCycles,
    reciprocalRelatedLinks,
    errors,
    warnings,
    recordsForRuntime: records,
  };
}
