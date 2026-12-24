import { z } from "zod";

export const CURRENT_DICTIONARY_SCHEMA_VERSION = 2 as const;
export const LEGACY_DICTIONARY_SCHEMA_VERSION = 1 as const;

export const originSchema = z.string().trim().min(1);
export const reviewStatusSchema = z.enum(["draft", "source-checked", "human-reviewed"]);

const localizedListSchema = z.object({
  bn: z.array(z.string().min(1)).min(1),
  en: z.array(z.string().min(1)).min(1),
});

export const sourceSchema = z
  .object({
    claim: z.string().min(1),
    url: z.string().url(),
    locator: z.string().min(1),
    bibliographyId: z.string().min(1),
    sourceId: z.string().min(1).optional(),
  })
  .passthrough();

export const reviewSchema = z.object({
  reviewedBy: z.string().min(1),
  reviewedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sourceLocator: z.string().min(1),
  supportedClaims: z.array(z.string().min(1)).min(1),
});

const compoundRules = (record: { kind: "single" | "compound"; components?: string[]; combinedMeaningSupported: boolean }, ctx: z.RefinementCtx) => {
  if (record.kind === "compound" && (!record.components || record.components.length < 2)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Compound records need at least two component IDs", path: ["components"] });
  }
  if (record.kind === "compound" && record.combinedMeaningSupported) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Compound meanings must be explicitly supported by a source", path: ["combinedMeaningSupported"] });
  }
};

export const legacyNameRecordSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    forms: z.object({
      bn: z.string().min(1),
      en: z.string().min(1),
      ar: z.string().min(1).optional(),
      fa: z.string().min(1).optional(),
      original: z.string().min(1).optional(),
    }),
    origin: z.array(originSchema).min(1),
    meaning: localizedListSchema,
    aliases: z
      .object({
        bn: z.array(z.string().min(1)).default([]),
        en: z.array(z.string().min(1)).default([]),
        ar: z.array(z.string().min(1)).default([]),
        fa: z.array(z.string().min(1)).default([]),
        original: z.array(z.string().min(1)).default([]),
      })
      .default({ bn: [], en: [], ar: [], fa: [], original: [] }),
    kind: z.enum(["single", "compound"]),
    tags: z.array(z.string().min(1)).default([]),
    relatedIds: z.array(z.string()).default([]),
    components: z.array(z.string()).optional(),
    combinedMeaningSupported: z.boolean().default(true),
    pronunciation: z.object({ ipa: z.string().min(1), note: z.string().min(1).optional() }).optional(),
    usage: z.array(z.string().min(1)).default([]),
    sources: z.array(sourceSchema).min(1),
    reviewStatus: reviewStatusSchema,
    review: reviewSchema.optional(),
  })
  .passthrough()
  .superRefine((record, ctx) => {
    compoundRules(record, ctx);
    if (record.reviewStatus === "human-reviewed" && !record.review) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Human-reviewed records need reviewer, date, locator, and supported claims", path: ["review"] });
    }
    if (record.reviewStatus !== "human-reviewed" && record.review) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Review metadata is reserved for human-reviewed records", path: ["review"] });
    }
  });

export const bcp47LanguageSchema = z.string().min(2).refine((value) => {
  try {
    return Intl.getCanonicalLocales(value).length === 1;
  } catch {
    return false;
  }
}, "Language must be a valid BCP 47 tag");

export const iso15924ScriptSchema = z.string().regex(/^[A-Z][a-z]{3}$/, "Script must be an ISO 15924 code such as Beng or Latn");

const localizedInformationSchema = z.union([
  z.string().min(1),
  z.object({ bn: z.string().min(1).optional(), en: z.string().min(1).optional() }).refine((value) => Boolean(value.bn || value.en), "Localized information needs Bengali or English text"),
]);

export const pairedMeaningSenseSchema = z.object({
  bn: z.string().min(1),
  en: z.string().min(1),
  sourceIds: z.array(z.string().min(1)).default([]),
});

export const versionedNameRecordSchema = z
  .object({
    schemaVersion: z.literal(CURRENT_DICTIONARY_SCHEMA_VERSION),
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    batchId: z.string().min(1),
    nativeSpelling: z.string().min(1),
    bengaliSpelling: z.string().min(1),
    latinSpelling: z.string().min(1),
    language: bcp47LanguageSchema,
    script: iso15924ScriptSchema,
    origin: z.array(z.string().min(1)).min(1),
    meanings: z.array(pairedMeaningSenseSchema).min(1),
    alternativeSpellings: z.array(z.string().min(1)).default([]),
    pronunciation: z.object({ ipa: z.string().min(1), note: z.string().min(1).optional() }).optional(),
    pronunciationBn: z.string().min(1).optional(),
    genderUsage: z.array(z.string().min(1)).min(1).optional(),
    culturalInformation: localizedInformationSchema.optional(),
    religiousInformation: localizedInformationSchema.optional(),
    relatedIds: z.array(z.string()).default([]),
    sources: z.array(sourceSchema).min(1),
    reviewStatus: reviewStatusSchema,
    review: reviewSchema.optional(),
  })
  .passthrough()
  .superRefine((record, ctx) => {
    if (record.reviewStatus === "human-reviewed" && !record.review) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Human-reviewed records need reviewer, date, locator, and supported claims", path: ["review"] });
    }
    if (record.reviewStatus !== "human-reviewed" && record.review) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Review metadata is reserved for human-reviewed records", path: ["review"] });
    }
  });

export const nameRecordSchema = z.union([versionedNameRecordSchema, legacyNameRecordSchema]);

export type LegacyNameRecord = z.infer<typeof legacyNameRecordSchema>;
export type VersionedNameRecord = z.infer<typeof versionedNameRecordSchema>;
export type ParsedDictionaryRecord = z.infer<typeof nameRecordSchema>;
export type PairedMeaningSense = z.infer<typeof pairedMeaningSenseSchema>;
export type Origin = string;
export type ReviewStatus = z.infer<typeof reviewStatusSchema>;

export type NameRecord = LegacyNameRecord & {
  schemaVersion: 1 | 2;
  batchId: string;
  nativeSpelling?: string;
  bengaliSpelling: string;
  latinSpelling: string;
  language: string;
  script: string;
  meanings?: PairedMeaningSense[];
  alternativeSpellings: string[];
  pronunciationBn?: string;
  genderUsage?: string[];
  culturalInformation?: unknown;
  religiousInformation?: unknown;
};

export function isVersionedNameRecord(record: ParsedDictionaryRecord): record is VersionedNameRecord {
  return "schemaVersion" in record && record.schemaVersion === CURRENT_DICTIONARY_SCHEMA_VERSION;
}
