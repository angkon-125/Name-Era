import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import productionManifest from "../../../data/releases/manifest.json";
import arabic from "../../../data/names/arabic.json";
import bengali from "../../../data/names/bengali.json";
import persian from "../../../data/names/persian.json";
import sanskrit from "../../../data/names/sanskrit.json";
import { adaptDictionaryRecord } from "./adapter";
import { getPublishedRecords } from "./publication";
import { approvedBatchEnvelopeSchema, releaseManifestSchema } from "./release-manifest";
import { nameRecordSchema, type NameRecord } from "./schema";

const rawBatches = [
  ["legacy-arabic", arabic],
  ["legacy-bengali", bengali],
  ["legacy-persian", persian],
  ["legacy-sanskrit", sanskrit],
] as const;

export const ALL_RECORDS: NameRecord[] = rawBatches.flatMap(([batchId, records]) => records.map((record) => adaptDictionaryRecord(nameRecordSchema.parse(record), batchId)));
export const HUMAN_REVIEWED_RECORDS = getPublishedRecords(ALL_RECORDS);
export const SOURCE_CHECKED_RECORDS = ALL_RECORDS.filter((record) => record.reviewStatus === "source-checked");

function loadProductionRecords(): NameRecord[] {
  const manifest = releaseManifestSchema.parse(productionManifest);
  if (!manifest.activeVersion) return [];
  const active = manifest.releases.find((release) => release.version === manifest.activeVersion);
  if (!active) throw new Error(`Active production release ${manifest.activeVersion} is missing from data/releases/manifest.json`);
  const expectedPrefix = "data/releases/approved/";
  if (!active.path.startsWith(expectedPrefix)) throw new Error(`Production release path must stay under ${expectedPrefix}`);
  const fileName = active.path.slice(expectedPrefix.length);
  const filePath = resolve(process.cwd(), join("data", "releases", "approved", fileName));
  const envelope = approvedBatchEnvelopeSchema.parse(JSON.parse(readFileSync(filePath, "utf8")) as unknown);
  if (envelope.releaseVersion !== active.version) throw new Error(`Production release ${active.version} has a mismatched envelope version`);
  return envelope.records.map((record) => adaptDictionaryRecord(record, active.version));
}

export const PRODUCTION_RECORDS = loadProductionRecords();

export function isLocalPreview() {
  return process.env.NODE_ENV === "development" || process.env.NAME_ERA_PREVIEW === "1";
}

export function getCurrentRecords() {
  return isLocalPreview() ? SOURCE_CHECKED_RECORDS : PRODUCTION_RECORDS;
}

export function getPublicRecords() {
  return PRODUCTION_RECORDS;
}

export function getRecordBySlug(slug: string) {
  return getCurrentRecords().find((record) => record.slug === slug);
}

export function getRecordById(id: string) {
  return getCurrentRecords().find((record) => record.id === id);
}

export function getDailyRecord() {
  const records = getCurrentRecords();
  if (records.length === 0) return undefined;
  const day = Math.floor(Date.now() / 86_400_000);
  return records[day % records.length];
}

export function countByReviewStatus() {
  const records = isLocalPreview() ? ALL_RECORDS : PRODUCTION_RECORDS;
  return records.reduce(
    (counts, record) => {
      counts[record.reviewStatus] += 1;
      return counts;
    },
    { draft: 0, "source-checked": 0, "human-reviewed": 0 } as Record<NameRecord["reviewStatus"], number>,
  );
}
