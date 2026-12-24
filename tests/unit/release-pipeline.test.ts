import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { fingerprintRecord } from "../../tools/dictionary-editor/editor-data";
import { prepareProductionRelease, rollbackProductionRelease, validateProductionRelease, verifyProductionRelease } from "../../tools/dictionary-editor/release-pipeline";

const temporaryDirectories: string[] = [];

function source(id: string, bibliographyId = "wiktionary", sourceId?: string) {
  return {
    claim: `Synthetic claim ${id}`,
    url: `https://example.invalid/${id}`,
    locator: "synthetic public locator",
    bibliographyId,
    ...(sourceId ? { sourceId } : {}),
  };
}

function legacyRecord(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    slug: id,
    forms: { bn: `পরীক্ষা ${id}`, en: `Test ${id}` },
    origin: ["Synthetic origin"],
    meaning: { bn: ["পরীক্ষা অর্থ"], en: ["fixture meaning"] },
    aliases: { bn: [], en: [], ar: [], fa: [], original: [] },
    kind: "single",
    tags: ["synthetic"],
    relatedIds: [],
    combinedMeaningSupported: false,
    usage: ["given-name"],
    sources: [source(id)],
    reviewStatus: "human-reviewed",
    review: {
      reviewedBy: "Private Test Reviewer",
      reviewedOn: "2026-12-24",
      sourceLocator: "synthetic review locator",
      supportedClaims: ["Synthetic claim checked by the owner"],
    },
    ...overrides,
  };
}

function versionedRecord(id: string, overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 2,
    id,
    slug: id,
    batchId: "synthetic-v2",
    nativeSpelling: "テスト",
    bengaliSpelling: `পরীক্ষা ${id}`,
    latinSpelling: `Test ${id}`,
    language: "ja",
    script: "Hira",
    origin: ["Synthetic origin"],
    meanings: [{ bn: "পরীক্ষা অর্থ", en: "fixture meaning", sourceIds: ["source-1"] }],
    alternativeSpellings: [],
    relatedIds: [],
    sources: [source(id, "wiktionary", "source-1")],
    reviewStatus: "human-reviewed",
    review: {
      reviewedBy: "Private Test Reviewer",
      reviewedOn: "2026-12-24",
      sourceLocator: "synthetic review locator",
      supportedClaims: ["Synthetic claim checked by the owner"],
    },
    ...overrides,
  };
}

async function writeBatch(directory: string, name: string, records: unknown[]) {
  const file = join(directory, name);
  await writeFile(file, `${JSON.stringify(records, null, 2)}\n`, "utf8");
  return file;
}

async function workspace() {
  const directory = await mkdtemp(join(tmpdir(), "name-era-phase12-release-"));
  temporaryDirectories.push(directory);
  return { directory, releaseRoot: join(directory, "data", "releases") };
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("Phase 12 production release pipeline", () => {
  it("prepares and verifies a positive release without publishing private reviewer data", async () => {
    const { directory, releaseRoot } = await workspace();
    const input = await writeBatch(directory, "approved.json", [legacyRecord("fixture-one"), legacyRecord("fixture-two")]);
    const report = await validateProductionRelease([input], releaseRoot, "v12-positive");
    expect(report.validForRelease).toBe(true);
    expect(report.recordCount).toBe(2);
    expect(report.diff.added).toEqual(["fixture-one", "fixture-two"]);

    await prepareProductionRelease({ inputPaths: [input], releaseRoot, version: "v12-positive", confirmation: "PREPARE v12-positive" });
    const verified = await verifyProductionRelease(releaseRoot);
    expect(verified.valid).toBe(true);
    expect(verified.activeVersion).toBe("v12-positive");
    const output = await readFile(join(releaseRoot, "approved", "v12-positive.json"), "utf8");
    expect(output).not.toContain("Private Test Reviewer");
    expect(output).not.toContain("synthetic-v2");
    expect(output).toContain("Human editorial review (identity withheld)");
  });

  it("blocks mixed approval states, invalid bibliography, missing translations and duplicate identities", async () => {
    const { directory, releaseRoot } = await workspace();
    const mixed = await writeBatch(directory, "mixed.json", [legacyRecord("approved-one"), { ...legacyRecord("pending-one"), reviewStatus: "source-checked", review: undefined }]);
    const mixedReport = await validateProductionRelease([mixed], releaseRoot, "v12-mixed");
    expect(mixedReport.validForRelease).toBe(false);
    expect(mixedReport.validation.unapprovedRecords).toContain("pending-one");

    const invalidSource = await writeBatch(directory, "invalid-source.json", [legacyRecord("invalid-source", { sources: [source("invalid-source", "unknown-bibliography")] })]);
    const invalidSourceReport = await validateProductionRelease([invalidSource], releaseRoot, "v12-invalid-source");
    expect(invalidSourceReport.validation.bibliographyIssues.length).toBeGreaterThan(0);

    const missingMeaning = await writeBatch(directory, "missing-meaning.json", [legacyRecord("missing-meaning", { meaning: { bn: [], en: [] } })]);
    const missingMeaningReport = await validateProductionRelease([missingMeaning], releaseRoot, "v12-missing-meaning");
    expect(missingMeaningReport.validation.missingTranslations.length).toBeGreaterThan(0);

    const duplicate = await writeBatch(directory, "duplicate.json", [legacyRecord("duplicate-id"), legacyRecord("duplicate-id", { slug: "duplicate-id-two" })]);
    const duplicateReport = await validateProductionRelease([duplicate], releaseRoot, "v12-duplicate");
    expect(duplicateReport.validation.duplicateIds).toEqual(["duplicate-id"]);
  });

  it("requires valid meaning-source links and rejects modified approval fingerprints", async () => {
    const { directory, releaseRoot } = await workspace();
    const invalidLink = await writeBatch(directory, "invalid-link.json", [versionedRecord("invalid-link", { meanings: [{ bn: "পরীক্ষা অর্থ", en: "fixture meaning", sourceIds: ["missing-source"] }] })]);
    const invalidLinkReport = await validateProductionRelease([invalidLink], releaseRoot, "v12-invalid-link");
    expect(invalidLinkReport.validForRelease).toBe(false);
    expect(invalidLinkReport.validation.meaningSourceIssues.length).toBeGreaterThan(0);

    const base = legacyRecord("fingerprinted");
    const withFingerprint = { ...base, editorialApprovalFingerprint: fingerprintRecord(base) };
    const validFingerprint = await writeBatch(directory, "fingerprint-ok.json", [withFingerprint]);
    expect((await validateProductionRelease([validFingerprint], releaseRoot, "v12-fingerprint-ok")).validForRelease).toBe(true);
    const modified = await writeBatch(directory, "fingerprint-bad.json", [{ ...withFingerprint, meaning: { bn: ["পরিবর্তিত"], en: ["changed"] } }]);
    const modifiedReport = await validateProductionRelease([modified], releaseRoot, "v12-fingerprint-bad");
    expect(modifiedReport.validation.approvalFingerprintIssues.length).toBeGreaterThan(0);
  });

  it("allows reciprocal related links but rejects component dependency cycles and broken references", async () => {
    const { directory, releaseRoot } = await workspace();
    const reciprocal = await writeBatch(directory, "reciprocal.json", [legacyRecord("related-a", { relatedIds: ["related-b"] }), legacyRecord("related-b", { relatedIds: ["related-a"] })]);
    const reciprocalReport = await validateProductionRelease([reciprocal], releaseRoot, "v12-reciprocal");
    expect(reciprocalReport.validForRelease).toBe(true);
    expect(reciprocalReport.validation.reciprocalRelatedLinks).toEqual([["related-a", "related-b"]]);

    const cycle = await writeBatch(directory, "component-cycle.json", [
      legacyRecord("component-a", { kind: "compound", components: ["component-b", "component-c"] }),
      legacyRecord("component-b", { kind: "compound", components: ["component-a", "component-c"] }),
      legacyRecord("component-c", { kind: "compound", components: ["component-a", "component-b"] }),
    ]);
    const cycleReport = await validateProductionRelease([cycle], releaseRoot, "v12-component-cycle");
    expect(cycleReport.validForRelease).toBe(false);
    expect(cycleReport.validation.componentDependencyCycles.length).toBeGreaterThan(0);

    const broken = await writeBatch(directory, "broken-reference.json", [legacyRecord("broken-reference", { relatedIds: ["not-published"] })]);
    const brokenReport = await validateProductionRelease([broken], releaseRoot, "v12-broken-reference");
    expect(brokenReport.validation.invalidRelationships.length).toBeGreaterThan(0);
  });

  it("supports an empty release, deterministic output, and local rollback", async () => {
    const { directory, releaseRoot } = await workspace();
    const empty = await writeBatch(directory, "empty.json", []);
    const emptyReport = await validateProductionRelease([empty], releaseRoot, "v12-empty");
    expect(emptyReport.validForRelease).toBe(true);
    expect(emptyReport.publicationBlocked).toBe(true);

    const first = await writeBatch(directory, "first.json", [legacyRecord("rollback-one")]);
    await prepareProductionRelease({ inputPaths: [first], releaseRoot, version: "v12-first", confirmation: "PREPARE v12-first" });
    const second = await writeBatch(directory, "second.json", [legacyRecord("rollback-one"), legacyRecord("rollback-two")]);
    const reportA = await validateProductionRelease([second], releaseRoot, "v12-second");
    const reportB = await validateProductionRelease([second], releaseRoot, "v12-second");
    expect(reportA.contentSha256).toBe(reportB.contentSha256);
    expect(reportA.fileSha256).toBe(reportB.fileSha256);
    await prepareProductionRelease({ inputPaths: [second], releaseRoot, version: "v12-second", confirmation: "PREPARE v12-second" });
    expect((await verifyProductionRelease(releaseRoot)).activeVersion).toBe("v12-second");
    await rollbackProductionRelease({ releaseRoot, version: "v12-first", confirmation: "ROLLBACK v12-first" });
    const rolledBack = await verifyProductionRelease(releaseRoot);
    expect(rolledBack.valid).toBe(true);
    expect(rolledBack.activeVersion).toBe("v12-first");
  });
});
