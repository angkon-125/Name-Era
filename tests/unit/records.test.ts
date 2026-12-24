import { describe, expect, it } from "vitest";
import { ALL_RECORDS, getPublicRecords } from "@/lib/data/records";
import { getPublishedRecords, isPublishedRecord } from "@/lib/data/publication";

describe("publication compatibility", () => {
  it("keeps all existing records source-checked and public records empty", () => {
    expect(ALL_RECORDS).toHaveLength(16);
    expect(ALL_RECORDS.every((record) => record.reviewStatus === "source-checked")).toBe(true);
    expect(getPublicRecords()).toHaveLength(0);
    expect(getPublishedRecords(ALL_RECORDS)).toHaveLength(0);
    expect(isPublishedRecord(ALL_RECORDS[0])).toBe(false);
  });
});
