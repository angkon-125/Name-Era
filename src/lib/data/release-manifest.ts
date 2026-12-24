import { z } from "zod";
import { nameRecordSchema } from "./schema";

export const RELEASE_MANIFEST_SCHEMA_VERSION = 1 as const;
export const APPROVED_BATCH_SCHEMA_VERSION = 1 as const;

const hashSchema = z.string().regex(/^[a-f0-9]{64}$/u, "Expected a lowercase SHA-256 hash");
const safeVersionSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u, "Release versions must be path-safe");
const releasePathSchema = z.string().regex(/^data\/releases\/approved\/[A-Za-z0-9][A-Za-z0-9._-]{0,63}\.json$/u, "Release files must stay in data/releases/approved");

export const releaseDiffSchema = z.object({
  added: z.array(z.string()).default([]),
  updated: z.array(z.string()).default([]),
  removed: z.array(z.string()).default([]),
});

export const releaseManifestEntrySchema = z.object({
  version: safeVersionSchema,
  path: releasePathSchema,
  recordCount: z.number().int().nonnegative(),
  contentSha256: hashSchema,
  fileSha256: hashSchema,
  batchIds: z.array(z.string().min(1)).default([]),
  recordIds: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)).default([]),
  approvalFingerprints: z.record(hashSchema).default({}),
  diff: releaseDiffSchema.default({}),
});

export const releaseManifestSchema = z.object({
  schemaVersion: z.literal(RELEASE_MANIFEST_SCHEMA_VERSION),
  activeVersion: safeVersionSchema.nullable(),
  releases: z.array(releaseManifestEntrySchema).default([]),
});

export const approvedBatchEnvelopeSchema = z.object({
  schemaVersion: z.literal(APPROVED_BATCH_SCHEMA_VERSION),
  releaseVersion: safeVersionSchema,
  records: z.array(nameRecordSchema),
});

export type ReleaseDiff = z.infer<typeof releaseDiffSchema>;
export type ReleaseManifestEntry = z.infer<typeof releaseManifestEntrySchema>;
export type ReleaseManifest = z.infer<typeof releaseManifestSchema>;
export type ApprovedBatchEnvelope = z.infer<typeof approvedBatchEnvelopeSchema>;

export const EMPTY_RELEASE_MANIFEST: ReleaseManifest = {
  schemaVersion: RELEASE_MANIFEST_SCHEMA_VERSION,
  activeVersion: null,
  releases: [],
};

export function isSafeReleaseVersion(value: string) {
  return safeVersionSchema.safeParse(value).success;
}

export function releasePathForVersion(version: string) {
  if (!isSafeReleaseVersion(version)) throw new Error(`Unsafe release version: ${version}`);
  return `data/releases/approved/${version}.json`;
}
