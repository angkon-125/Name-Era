import arabic from "../../../data/names/arabic.json";
import bengali from "../../../data/names/bengali.json";
import persian from "../../../data/names/persian.json";
import sanskrit from "../../../data/names/sanskrit.json";
import { adaptDictionaryRecord } from "./adapter";
import { getPublishedRecords } from "./publication";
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

export function isLocalPreview() {
  return process.env.NODE_ENV === "development" || process.env.NAME_ERA_PREVIEW === "1";
}

export function getCurrentRecords() {
  return isLocalPreview() ? SOURCE_CHECKED_RECORDS : HUMAN_REVIEWED_RECORDS;
}

export function getPublicRecords() {
  return HUMAN_REVIEWED_RECORDS;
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
  return ALL_RECORDS.reduce(
    (counts, record) => {
      counts[record.reviewStatus] += 1;
      return counts;
    },
    { draft: 0, "source-checked": 0, "human-reviewed": 0 } as Record<NameRecord["reviewStatus"], number>,
  );
}
