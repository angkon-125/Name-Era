import type { NameRecord } from "./schema";

export function isPublishedRecord(record: Pick<NameRecord, "reviewStatus" | "review">) {
  return record.reviewStatus === "human-reviewed" && Boolean(record.review);
}

export function getPublishedRecords(records: NameRecord[]) {
  return records.filter(isPublishedRecord);
}
