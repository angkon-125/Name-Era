import { createHash } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import { basename, extname, join, relative, resolve } from "node:path";
import { adaptDictionaryRecord } from "../../src/lib/data/adapter";
import { validateDictionaryInputs, type DictionaryValidationSummary } from "../../src/lib/data/importer";
import { toPublicDictionaryRecord } from "../../src/lib/data/publication";
import { bcp47LanguageSchema, nameRecordSchema, sourceSchema, type NameRecord, type ParsedDictionaryRecord, type ReviewStatus } from "../../src/lib/data/schema";

export type DecisionKind = "approved" | "correction-requested";

export type EditorialDecision = {
  recordId: string;
  decision: DecisionKind;
  reviewer: string;
  reviewedOn: string;
  supportedClaims: string[];
  sourceLocator: string;
  notes: string;
  recordSha256: string;
  createdAt: string;
  updatedAt: string;
};

export type CorrectionPatch = {
  bengaliSpelling?: string;
  latinSpelling?: string;
  nativeSpelling?: string;
  meaningBn?: string[];
  meaningEn?: string[];
  alternativeSpellings?: string[];
  sourceReferences?: Array<{ claim: string; url: string; locator: string; bibliographyId: string; sourceId?: string }>;
  language?: string;
  origin?: string[];
};

export type CorrectionOverlay = {
  recordId: string;
  baseRecordSha256: string;
  patch: CorrectionPatch;
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type EditorRecord = {
  id: string;
  slug: string;
  batchId: string;
  file: string;
  sourceKind: "application-corpus" | "owner-supplied-batch";
  raw: ParsedDictionaryRecord;
  effectiveRaw: ParsedDictionaryRecord;
  runtime: NameRecord;
  originalRecordSha256: string;
  recordSha256: string;
  correction?: CorrectionOverlay;
};

export type EditorCorpus = {
  root: string;
  inputPaths: string[];
  externalInput: string;
  externalAvailable: boolean;
  externalWarning?: string;
  summary: DictionaryValidationSummary;
  records: EditorRecord[];
};

export type DistributionItem = { label: string; count: number };

export type MissingFieldWarning = {
  recordId: string;
  slug: string;
  code: string;
  message: string;
};

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function payloadFor(value: unknown, filePath: string): { records: unknown[]; batchId: string } {
  const defaultBatchId = basename(filePath, extname(filePath));
  if (Array.isArray(value)) return { records: value, batchId: defaultBatchId };
  if (isObject(value) && Array.isArray(value.records)) {
    return { records: value.records, batchId: typeof value.batchId === "string" && value.batchId.trim() ? value.batchId : defaultBatchId };
  }
  if (isObject(value) && Array.isArray(value.entries)) {
    return { records: value.entries, batchId: typeof value.batchId === "string" && value.batchId.trim() ? value.batchId : defaultBatchId };
  }
  throw new Error("JSON batch must be an array or an object containing a records/entries array");
}

export async function collectJsonFiles(inputPaths: string[]): Promise<string[]> {
  const files: string[] = [];
  async function walk(inputPath: string) {
    const resolved = resolve(inputPath);
    const details = await stat(resolved);
    if (details.isFile()) {
      if (extname(resolved).toLowerCase() === ".json") files.push(resolved);
      return;
    }
    if (!details.isDirectory()) return;
    const entries = await readdir(resolved, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const child = join(resolved, entry.name);
      if (entry.isDirectory()) await walk(child);
      else if (entry.isFile() && extname(entry.name).toLowerCase() === ".json") files.push(child);
    }
  }
  for (const inputPath of inputPaths) await walk(inputPath);
  return files.sort();
}

export async function readRawInputRecords(inputPaths: string[]) {
  const files = await collectJsonFiles(inputPaths);
  const records: Array<{ id: string; batchId: string; file: string; raw: ParsedDictionaryRecord }> = [];
  for (const file of files) {
    const payload = payloadFor(JSON.parse(await readFile(file, "utf8")) as unknown, file);
    for (const raw of payload.records) {
      if (isObject(raw) && typeof raw.id === "string") {
        records.push({ id: raw.id, batchId: payload.batchId, file, raw: raw as ParsedDictionaryRecord });
      }
    }
  }
  return records;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (isObject(value)) {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalize(value[key])]));
  }
  return value;
}

export function fingerprintRecord(value: unknown) {
  return createHash("sha256").update(JSON.stringify(canonicalize(value))).digest("hex");
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function stringValues(value: unknown) {
  return Array.isArray(value) ? value.map(stringValue).filter(Boolean) : [];
}

export function parseCorrectionPatch(value: unknown): CorrectionPatch {
  if (!isObject(value)) throw new Error("Correction patch must be an object");
  const patch: CorrectionPatch = {};
  const assignString = (key: "bengaliSpelling" | "latinSpelling" | "nativeSpelling") => {
    if (value[key] !== undefined) {
      const parsed = stringValue(value[key]);
      if (!parsed) throw new Error(`${key} correction must be a non-empty string`);
      patch[key] = parsed;
    }
  };
  assignString("bengaliSpelling");
  assignString("latinSpelling");
  assignString("nativeSpelling");
  for (const key of ["meaningBn", "meaningEn", "alternativeSpellings", "origin"] as const) {
    if (value[key] !== undefined) {
      const parsed = stringValues(value[key]);
      if (key !== "alternativeSpellings" && parsed.length === 0) throw new Error(`${key} correction must contain at least one value`);
      patch[key] = parsed;
    }
  }
  if (value.language !== undefined) {
    const language = stringValue(value.language);
    if (!bcp47LanguageSchema.safeParse(language).success) throw new Error("language correction must be a valid BCP 47 tag");
    patch.language = language;
  }
  if (value.sourceReferences !== undefined) {
    if (!Array.isArray(value.sourceReferences) || value.sourceReferences.length === 0) throw new Error("sourceReferences correction must contain at least one source");
    const sources = value.sourceReferences.map((source) => sourceSchema.safeParse(source));
    if (sources.some((source) => !source.success)) throw new Error("Every corrected source reference needs claim, HTTPS URL, locator and bibliography ID");
    patch.sourceReferences = sources.flatMap((source) => source.success ? [source.data] : []);
  }
  return patch;
}

export function applyCorrectionOverlay(raw: ParsedDictionaryRecord, patch: CorrectionPatch): ParsedDictionaryRecord {
  const source = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>;
  const forms = isObject(source.forms) ? { ...source.forms } : {};
  const isVersioned = source.schemaVersion === 2;
  if (patch.bengaliSpelling) {
    if (isVersioned) source.bengaliSpelling = patch.bengaliSpelling;
    forms.bn = patch.bengaliSpelling;
  }
  if (patch.latinSpelling) {
    if (isVersioned) source.latinSpelling = patch.latinSpelling;
    forms.en = patch.latinSpelling;
  }
  if (patch.nativeSpelling) {
    if (isVersioned) source.nativeSpelling = patch.nativeSpelling;
    forms.original = patch.nativeSpelling;
  }
  if (!isVersioned) source.forms = forms;
  if (isVersioned) {
    if (patch.meaningBn || patch.meaningEn) {
      const bn = patch.meaningBn ?? [];
      const en = patch.meaningEn ?? [];
      if (bn.length !== en.length || bn.length === 0) throw new Error("Corrected Bengali and English meanings must have the same non-empty length");
      source.meanings = bn.map((value, index) => ({ bn: value, en: en[index], sourceIds: [] }));
    }
    if (patch.alternativeSpellings) source.alternativeSpellings = [...patch.alternativeSpellings];
    if (patch.language) source.language = patch.language;
  } else {
    if (patch.meaningBn || patch.meaningEn) {
      const bn = patch.meaningBn ?? [];
      const en = patch.meaningEn ?? [];
      if (bn.length !== en.length || bn.length === 0) throw new Error("Corrected Bengali and English meanings must have the same non-empty length");
      source.meaning = { bn, en };
    }
    if (patch.alternativeSpellings) {
      const aliases = isObject(source.aliases) ? { ...source.aliases } : {};
      aliases.en = [...patch.alternativeSpellings];
      source.aliases = aliases;
    }
  }
  if (patch.sourceReferences) source.sources = patch.sourceReferences.map((source) => ({ ...source }));
  if (patch.origin) source.origin = [...patch.origin];
  source.reviewStatus = "source-checked";
  delete source.review;
  const parsed = nameRecordSchema.safeParse(source);
  if (!parsed.success) throw new Error("Correction would make the record invalid");
  return parsed.data;
}

export async function loadCorrections(filePath: string): Promise<CorrectionOverlay[]> {
  try {
    const parsed = JSON.parse(await readFile(filePath, "utf8")) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((value) => {
      if (!isObject(value) || typeof value.recordId !== "string" || typeof value.baseRecordSha256 !== "string" || typeof value.note !== "string") return [];
      try {
        return [{
          recordId: value.recordId,
          baseRecordSha256: value.baseRecordSha256,
          patch: parseCorrectionPatch(value.patch),
          note: value.note,
          createdAt: typeof value.createdAt === "string" ? value.createdAt : "",
          updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : "",
        } satisfies CorrectionOverlay];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

function recordSourceKind(file: string, root: string) {
  const relativePath = relative(root, file).replaceAll("\\", "/");
  return relativePath.startsWith("data/names/") ? "application-corpus" as const : "owner-supplied-batch" as const;
}

export async function loadEditorCorpus(root: string, externalInput = process.env.NAME_ERA_EXTERNAL_DICTIONARY ?? "E:\\DOWNLOADS\\Name-Era-111-drafts.json", corrections: CorrectionOverlay[] = []): Promise<EditorCorpus> {
  const applicationInput = join(root, "data", "names");
  const inputPaths = [applicationInput];
  let externalAvailable = false;
  let externalWarning: string | undefined;
  try {
    const details = await stat(externalInput);
    externalAvailable = details.isFile() && extname(externalInput).toLowerCase() === ".json";
    if (externalAvailable) inputPaths.push(externalInput);
    else externalWarning = "The configured external dictionary path is not a JSON file.";
  } catch {
    externalWarning = `External dictionary not found at ${externalInput}; showing the application corpus only.`;
  }

  const summary = await validateDictionaryInputs(inputPaths);
  const rawRecords = await readRawInputRecords(inputPaths);
  const rawById = new Map(rawRecords.map((item) => [item.id, item]));
  const correctionsById = new Map(corrections.map((correction) => [correction.recordId, correction]));
  const records = summary.recordsForRuntime.flatMap((runtime) => {
    const raw = rawById.get(runtime.id);
    if (!raw) return [];
    const originalRecordSha256 = fingerprintRecord(raw.raw);
    const candidateCorrection = correctionsById.get(runtime.id);
    let effectiveRaw = raw.raw;
    let effectiveRuntime = runtime;
    let correction: CorrectionOverlay | undefined;
    if (candidateCorrection?.baseRecordSha256 === originalRecordSha256) {
      try {
        effectiveRaw = applyCorrectionOverlay(raw.raw, candidateCorrection.patch);
        effectiveRuntime = adaptDictionaryRecord(effectiveRaw, runtime.batchId);
        correction = candidateCorrection;
      } catch {
        // A malformed or stale local overlay is kept in the file for inspection but never replaces the source record.
      }
    }
    return [{
      id: runtime.id,
      slug: runtime.slug,
      batchId: runtime.batchId,
      file: raw.file,
      sourceKind: recordSourceKind(raw.file, root),
      raw: raw.raw,
      effectiveRaw,
      runtime: effectiveRuntime,
      originalRecordSha256,
      recordSha256: fingerprintRecord(effectiveRaw),
      correction,
    } satisfies EditorRecord];
  });
  return { root, inputPaths, externalInput, externalAvailable, externalWarning, summary, records };
}

export async function loadDecisions(filePath: string): Promise<EditorialDecision[]> {
  try {
    const parsed = JSON.parse(await readFile(filePath, "utf8")) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is EditorialDecision => isObject(value) && typeof value.recordId === "string" && (value.decision === "approved" || value.decision === "correction-requested"));
  } catch {
    return [];
  }
}

export function decisionFor(decisions: EditorialDecision[], recordId: string) {
  return decisions.find((decision) => decision.recordId === recordId);
}

export function isDecisionCurrent(record: EditorRecord, decision: EditorialDecision | undefined) {
  return Boolean(decision && decision.recordSha256 === record.recordSha256);
}

export function missingFieldWarnings(record: EditorRecord): MissingFieldWarning[] {
  const warnings: MissingFieldWarning[] = [];
  const runtime = record.runtime;
  const add = (code: string, message: string) => warnings.push({ recordId: record.id, slug: record.slug, code, message });
  if (!runtime.bengaliSpelling?.trim()) add("missing-bengali-spelling", "Bengali spelling is missing.");
  if (!runtime.latinSpelling?.trim()) add("missing-latin-spelling", "Latin spelling is missing.");
  if (runtime.language === "und") add("language-und", "Language identifier is not supplied in this legacy record.");
  if (!runtime.nativeSpelling?.trim()) add("missing-original-spelling", "Original/native spelling is not documented.");
  if (!runtime.script?.trim()) add("missing-script", "Script identifier is missing.");
  if (!runtime.meanings?.length) add("missing-meanings", "Paired Bengali and English meanings are missing.");
  if (!runtime.sources.length) add("missing-sources", "No source references are present.");
  if (runtime.reviewStatus === "human-reviewed" && !runtime.review) add("missing-review", "Human-reviewed status has no review metadata.");
  return warnings;
}

function distribution(records: EditorRecord[], values: (record: EditorRecord) => string[]) {
  const counts = new Map<string, number>();
  for (const record of records) for (const value of values(record)) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function candidateDiff(candidate: ReturnType<typeof buildReleaseCandidate>, previousRecords: ParsedDictionaryRecord[]) {
  const publicIds = new Set(candidate.records.map((record) => typeof record.id === "string" ? record.id : "").filter(Boolean));
  const current = candidate.records.flatMap((record) => {
    const parsed = nameRecordSchema.safeParse(record);
    return parsed.success ? [toPublicDictionaryRecord(parsed.data, publicIds)] : [];
  });
  const previousById = new Map(previousRecords.map((record) => [record.id, fingerprintRecord(record)]));
  const currentById = new Map(current.map((record) => [record.id, fingerprintRecord(record)]));
  return {
    added: [...currentById.keys()].filter((id) => !previousById.has(id)).sort(),
    updated: [...currentById.keys()].filter((id) => previousById.has(id) && previousById.get(id) !== currentById.get(id)).sort(),
    removed: [...previousById.keys()].filter((id) => !currentById.has(id)).sort(),
  };
}

export function buildReleaseManagement(corpus: EditorCorpus, decisions: EditorialDecision[], previousRecords: ParsedDictionaryRecord[] = []) {
  const candidate = buildReleaseCandidate(corpus, decisions);
  const blockedRecords = corpus.records.flatMap((record) => {
    const decision = decisionFor(decisions, record.id);
    const reasons: string[] = [];
    if (decision?.decision === "correction-requested" && isDecisionCurrent(record, decision)) reasons.push("Correction queued");
    if (decision?.decision === "approved" && !isDecisionCurrent(record, decision)) reasons.push("Approval fingerprint is stale");
    if (record.runtime.reviewStatus !== "human-reviewed" && !(decision?.decision === "approved" && isDecisionCurrent(record, decision))) reasons.push("Not human-reviewed");
    for (const warning of missingFieldWarnings(record)) reasons.push(warning.message);
    return reasons.length > 0 ? [{ id: record.id, reasons: [...new Set(reasons)] }] : [];
  });
  return {
    totalInventory: corpus.records.length,
    approvedRecords: corpus.records.filter((record) => record.runtime.reviewStatus === "human-reviewed" && Boolean(record.runtime.review)).length,
    pendingRecords: corpus.records.filter((record) => record.runtime.reviewStatus !== "human-reviewed").length,
    correctionQueue: corpus.records.filter((record) => {
      const decision = decisionFor(decisions, record.id);
      return Boolean(record.correction) || Boolean(decision?.decision === "correction-requested" && isDecisionCurrent(record, decision));
    }).length,
    releaseReadyRecords: candidate.recordCount,
    blockedRecords,
    releaseCandidate: {
      version: candidate.releaseVersion,
      recordCount: candidate.recordCount,
      contentSha256: candidate.contentSha256,
      publicationBlocked: candidate.recordCount === 0,
      staleApprovalIds: candidate.staleApprovalIds,
      diff: candidateDiff(candidate, previousRecords),
    },
  };
}

export function buildOverview(corpus: EditorCorpus, decisions: EditorialDecision[]) {
  const warnings = corpus.records.flatMap(missingFieldWarnings);
  const currentDecisionCount = { approved: 0, "correction-requested": 0 } as Record<DecisionKind, number>;
  for (const decision of decisions) if (currentDecisionCount[decision.decision] !== undefined) currentDecisionCount[decision.decision] += 1;
  return {
    inventory: {
      total: corpus.records.length,
      application: corpus.records.filter((record) => record.sourceKind === "application-corpus").length,
      external: corpus.records.filter((record) => record.sourceKind === "owner-supplied-batch").length,
      expectedExternal: corpus.externalAvailable ? 111 : null,
      expectedCombined: corpus.externalAvailable ? 127 : null,
    },
    counts: corpus.summary.reviewCounts,
    decisionCounts: currentDecisionCount,
    releaseManagement: buildReleaseManagement(corpus, decisions),
    languageDistribution: distribution(corpus.records, (record) => [record.runtime.language]),
    originDistribution: distribution(corpus.records, (record) => record.runtime.origin),
    missingFieldWarnings: warnings,
    duplicateIds: corpus.summary.duplicateIds,
    duplicateSlugs: corpus.summary.duplicateSlugs,
    aliasCollisions: corpus.summary.aliasCollisions,
    invalidRelationships: corpus.summary.invalidRelationships,
    circularRelationships: corpus.summary.circularRelationships,
    validation: {
      ok: corpus.summary.ok,
      files: corpus.summary.files,
      validRecords: corpus.summary.validRecords,
      schemaVersions: corpus.summary.schemaVersions,
      errors: corpus.summary.errors,
      warnings: corpus.summary.warnings,
    },
    externalAvailable: corpus.externalAvailable,
    externalInput: corpus.externalInput,
    externalWarning: corpus.externalWarning,
    privacy: {
      loopbackOnly: true,
      publicRoutes: false,
      publicAssets: false,
      immutableInputs: true,
      storedReviewNotes: "local-only editorial state",
    },
  };
}

function searchableText(record: EditorRecord) {
  const runtime = record.runtime;
  return [
    record.id,
    record.slug,
    record.batchId,
    runtime.bengaliSpelling,
    runtime.latinSpelling,
    runtime.nativeSpelling,
    ...Object.values(runtime.forms),
    ...Object.values(runtime.aliases).flat(),
    ...runtime.origin,
    runtime.language,
    runtime.script,
    ...(runtime.meanings?.flatMap((sense) => [sense.bn, sense.en]) ?? []),
  ].filter(Boolean).join(" ").toLocaleLowerCase();
}

export function serializeRecord(record: EditorRecord, decisions: EditorialDecision[]) {
  const decision = decisionFor(decisions, record.id);
  return {
    id: record.id,
    slug: record.slug,
    batchId: record.batchId,
    file: record.file,
    sourceKind: record.sourceKind,
    originalRecordSha256: record.originalRecordSha256,
    recordSha256: record.recordSha256,
    schemaVersion: record.runtime.schemaVersion,
    reviewStatus: record.runtime.reviewStatus,
    decision: decision && isDecisionCurrent(record, decision) ? decision : undefined,
    forms: record.runtime.forms,
    bengaliSpelling: record.runtime.bengaliSpelling,
    latinSpelling: record.runtime.latinSpelling,
    nativeSpelling: record.runtime.nativeSpelling,
    language: record.runtime.language,
    script: record.runtime.script,
    origin: record.runtime.origin,
    meanings: record.runtime.meanings ?? [],
    aliases: record.runtime.aliases,
    sources: record.runtime.sources,
    relatedIds: record.runtime.relatedIds,
    components: record.runtime.components,
    kind: record.runtime.kind,
    tags: record.runtime.tags,
    usage: record.runtime.usage,
    pronunciation: record.runtime.pronunciation,
    review: record.runtime.review,
    correction: record.correction,
    missingFields: missingFieldWarnings(record),
    raw: record.raw,
    effectiveRaw: record.effectiveRaw,
  };
}

export function listRecords(corpus: EditorCorpus, decisions: EditorialDecision[], options: { search?: string; status?: string; origin?: string; language?: string; page?: number; pageSize?: number }) {
  const search = options.search?.trim().toLocaleLowerCase() ?? "";
  const filtered = corpus.records.filter((record) => {
    const runtime = record.runtime;
    if (search && !searchableText(record).includes(search)) return false;
    if (options.status && options.status !== "all" && runtime.reviewStatus !== options.status) return false;
    if (options.origin && options.origin !== "all" && !runtime.origin.includes(options.origin)) return false;
    if (options.language && options.language !== "all" && runtime.language !== options.language) return false;
    return true;
  }).sort((a, b) => a.id.localeCompare(b.id));
  const pageSize = Math.min(50, Math.max(1, Number(options.pageSize) || 12));
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(pageCount, Math.max(1, Number(options.page) || 1));
  const start = (page - 1) * pageSize;
  return {
    page,
    pageSize,
    pageCount,
    total: filtered.length,
    records: filtered.slice(start, start + pageSize).map((record) => serializeRecord(record, decisions)),
  };
}

function releaseRecord(record: EditorRecord, decision: EditorialDecision): JsonObject {
  const source = JSON.parse(JSON.stringify(record.effectiveRaw)) as JsonObject;
  source.reviewStatus = "human-reviewed";
  source.review = {
    reviewedBy: decision.reviewer,
    reviewedOn: decision.reviewedOn,
    sourceLocator: decision.sourceLocator,
    supportedClaims: decision.supportedClaims,
  };
  return source;
}

export function buildReleaseCandidate(corpus: EditorCorpus, decisions: EditorialDecision[], requestedVersion?: string) {
  const selected = corpus.records.flatMap((record) => {
    const decision = decisionFor(decisions, record.id);
    return decision?.decision === "approved" && isDecisionCurrent(record, decision) ? [{ record, decision }] : [];
  });
  const records = selected.map(({ record, decision }) => releaseRecord(record, decision));
  const contentSha256 = fingerprintRecord(records);
  const releaseVersion = requestedVersion?.trim() || `candidate-${contentSha256.slice(0, 12)}`;
  return {
    schemaVersion: 1,
    releaseVersion,
    generatedBy: "Name Era local editorial dashboard",
    publication: "local-release-candidate-only",
    recordCount: records.length,
    contentSha256,
    batchIds: [...new Set(selected.map(({ record }) => record.batchId))].sort(),
    records,
    staleApprovalIds: decisions.filter((decision) => decision.decision === "approved" && !corpus.records.some((record) => record.id === decision.recordId && isDecisionCurrent(record, decision))).map((decision) => decision.recordId).sort(),
  };
}

export function releaseSummary(corpus: EditorCorpus, decisions: EditorialDecision[]) {
  const candidate = buildReleaseCandidate(corpus, decisions);
  return {
    releaseVersion: candidate.releaseVersion,
    recordCount: candidate.recordCount,
    batchIds: candidate.batchIds,
    contentSha256: candidate.contentSha256,
    staleApprovalIds: candidate.staleApprovalIds,
    publicationBlocked: candidate.recordCount === 0,
    note: "This is a local release candidate. It does not alter data/names, public indexes, Vercel output or deployment state.",
  };
}

export function reviewStatusLabel(status: ReviewStatus) {
  return status === "human-reviewed" ? "Human reviewed" : status === "source-checked" ? "Source checked" : "Draft";
}
