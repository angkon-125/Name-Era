import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildOverview,
  buildReleaseCandidate,
  fingerprintRecord,
  loadEditorCorpus,
  type CorrectionOverlay,
  listRecords,
  type EditorialDecision,
} from "../../tools/dictionary-editor/editor-data";

const root = process.cwd();

describe("local editorial dashboard data layer", () => {
  it("falls back to the application corpus without importing a missing external batch", async () => {
    const corpus = await loadEditorCorpus(root, join(root, "tests", "fixtures", "missing-owner-batch.json"));
    expect(corpus.externalAvailable).toBe(false);
    expect(corpus.records).toHaveLength(16);
    expect(buildOverview(corpus, []).inventory).toMatchObject({ total: 16, application: 16, external: 0 });
  });

  it("filters and paginates records deterministically", async () => {
    const corpus = await loadEditorCorpus(root, join(root, "tests", "fixtures", "missing-owner-batch.json"));
    const page = listRecords(corpus, [], { search: "নূর", page: 1, pageSize: 5 });
    expect(page.total).toBe(1);
    expect(page.records[0].id).toBe("noor-ar-001");
  });

  it("exports only explicit, current approvals and leaves raw records untouched", async () => {
    const corpus = await loadEditorCorpus(root, join(root, "tests", "fixtures", "missing-owner-batch.json"));
    const record = corpus.records[0];
    const rawBefore = JSON.stringify(record.raw);
    const decision: EditorialDecision = {
      recordId: record.id,
      decision: "approved",
      reviewer: "Test owner fixture",
      reviewedOn: "2026-12-24",
      supportedClaims: ["Fixture claim checked by the owner"],
      sourceLocator: "Fixture locator",
      notes: "Test-only decision; not a production approval.",
      recordSha256: record.recordSha256,
      createdAt: "2026-12-24T00:00:00.000Z",
      updatedAt: "2026-12-24T00:00:00.000Z",
    };
    const candidate = buildReleaseCandidate(corpus, [decision], "test-candidate");
    expect(candidate.recordCount).toBe(1);
    expect(candidate.records[0]).toMatchObject({ id: record.id, reviewStatus: "human-reviewed" });
    expect(candidate.records[0].review).toMatchObject({ reviewedBy: "Test owner fixture", sourceLocator: "Fixture locator" });
    expect(JSON.stringify(record.raw)).toBe(rawBefore);
  });

  it("uses a stable fingerprint for equivalent objects", () => {
    expect(fingerprintRecord({ b: 2, a: { d: 4, c: 3 } })).toBe(fingerprintRecord({ a: { c: 3, d: 4 }, b: 2 }));
  });

  it("keeps source records immutable and invalidates approval when a correction overlay changes content", async () => {
    const original = await loadEditorCorpus(root, join(root, "tests", "fixtures", "missing-owner-batch.json"));
    const record = original.records[0];
    const overlay: CorrectionOverlay = {
      recordId: record.id,
      baseRecordSha256: record.originalRecordSha256,
      patch: { bengaliSpelling: "সংশোধিত নাম", meaningBn: ["সংশোধিত অর্থ"], meaningEn: ["corrected meaning"] },
      note: "Test-only correction overlay.",
      createdAt: "2026-12-24T00:00:00.000Z",
      updatedAt: "2026-12-24T00:00:00.000Z",
    };
    const corrected = await loadEditorCorpus(root, join(root, "tests", "fixtures", "missing-owner-batch.json"), [overlay]);
    expect(corrected.records[0].runtime.bengaliSpelling).toBe("সংশোধিত নাম");
    expect(corrected.records[0].runtime.reviewStatus).toBe("source-checked");
    expect(record.runtime.forms.bn).not.toBe("সংশোধিত নাম");
    expect(corrected.records[0].recordSha256).not.toBe(record.recordSha256);
  });
});
