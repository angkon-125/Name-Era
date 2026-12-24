import { isVersionedNameRecord, type NameRecord, type ParsedDictionaryRecord } from "./schema";

/**
 * Public builds retain the fact that a human review happened without exposing
 * the private identity attached to the local editorial decision.
 */
export const PUBLIC_REVIEWER_LABEL = "Human editorial review (identity withheld)";

export function isPublishedRecord(record: Pick<NameRecord, "reviewStatus" | "review">) {
  return record.reviewStatus === "human-reviewed" && Boolean(record.review);
}

export function getPublishedRecords(records: NameRecord[]) {
  return records.filter(isPublishedRecord);
}

type PublicSource = {
  claim: string;
  url: string;
  locator: string;
  bibliographyId: string;
  sourceId?: string;
};

function publicSources(record: ParsedDictionaryRecord): PublicSource[] {
  return record.sources.map((source) => ({
    claim: source.claim,
    url: source.url,
    locator: source.locator,
    bibliographyId: source.bibliographyId,
    ...(source.sourceId ? { sourceId: source.sourceId } : {}),
  }));
}

function publicReview(record: ParsedDictionaryRecord) {
  if (!record.review) return undefined;
  return {
    reviewedBy: PUBLIC_REVIEWER_LABEL,
    reviewedOn: record.review.reviewedOn,
    sourceLocator: record.review.sourceLocator,
    supportedClaims: [...record.review.supportedClaims],
  };
}

function publicRelationshipIds(ids: string[] | undefined, publicIds?: ReadonlySet<string>) {
  if (!ids || !publicIds) return ids;
  return ids.filter((id) => publicIds.has(id));
}

/**
 * Project an approved editorial record into the intentionally smaller public
 * contract. The input remains untouched. Private reviewer notes, decision
 * timestamps, source file paths and editor-only extension fields are never
 * copied into the production batch.
 */
export function toPublicDictionaryRecord(record: ParsedDictionaryRecord, publicIds?: ReadonlySet<string>, publicBatchId = "public") : ParsedDictionaryRecord {
  if (isVersionedNameRecord(record)) {
    return {
      schemaVersion: 2,
      id: record.id,
      slug: record.slug,
      batchId: publicBatchId,
      nativeSpelling: record.nativeSpelling,
      bengaliSpelling: record.bengaliSpelling,
      latinSpelling: record.latinSpelling,
      language: record.language,
      script: record.script,
      origin: [...record.origin],
      meanings: record.meanings.map((sense) => ({ bn: sense.bn, en: sense.en, sourceIds: [...sense.sourceIds] })),
      alternativeSpellings: [...record.alternativeSpellings],
      ...(record.pronunciation ? { pronunciation: { ...record.pronunciation } } : {}),
      ...(record.pronunciationBn ? { pronunciationBn: record.pronunciationBn } : {}),
      ...(record.genderUsage ? { genderUsage: [...record.genderUsage] } : {}),
      ...(record.culturalInformation !== undefined ? { culturalInformation: record.culturalInformation } : {}),
      ...(record.religiousInformation !== undefined ? { religiousInformation: record.religiousInformation } : {}),
      relatedIds: publicRelationshipIds([...record.relatedIds], publicIds) ?? [],
      sources: publicSources(record),
      reviewStatus: "human-reviewed",
      review: publicReview(record),
    };
  }

  return {
    id: record.id,
    slug: record.slug,
    forms: { ...record.forms },
    origin: [...record.origin],
    meaning: { bn: [...record.meaning.bn], en: [...record.meaning.en] },
    aliases: {
      bn: [...record.aliases.bn],
      en: [...record.aliases.en],
      ar: [...record.aliases.ar],
      fa: [...record.aliases.fa],
      original: [...record.aliases.original],
    },
    kind: record.kind,
    tags: [...record.tags],
    relatedIds: publicRelationshipIds([...record.relatedIds], publicIds) ?? [],
    ...(record.components ? { components: publicRelationshipIds([...record.components], publicIds) ?? [] } : {}),
    combinedMeaningSupported: record.combinedMeaningSupported,
    ...(record.pronunciation ? { pronunciation: { ...record.pronunciation } } : {}),
    usage: [...record.usage],
    sources: publicSources(record),
    reviewStatus: "human-reviewed",
    review: publicReview(record),
  };
}
