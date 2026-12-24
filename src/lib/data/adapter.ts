import {
  isVersionedNameRecord,
  type LegacyNameRecord,
  type NameRecord,
  type ParsedDictionaryRecord,
  type VersionedNameRecord,
} from "./schema";

function scriptFromText(value: string) {
  if (/[؀-ۿ]/u.test(value)) return "Arab";
  if (/[ঀ-৿]/u.test(value)) return "Beng";
  if (/[ऀ-ॿ]/u.test(value)) return "Deva";
  if (/[Ͱ-Ͽ]/u.test(value)) return "Grek";
  if (/[Ѐ-ӿ]/u.test(value)) return "Cyrl";
  if (/[֐-׿]/u.test(value)) return "Hebr";
  if (/[぀-ゟ]/u.test(value)) return "Hira";
  if (/[゠-ヿ]/u.test(value)) return "Kana";
  if (/[가-힯]/u.test(value)) return "Hang";
  if (/[一-鿿]/u.test(value)) return "Hani";
  if (/[฀-๿]/u.test(value)) return "Thai";
  if (/[஀-௿]/u.test(value)) return "Taml";
  return "Latn";
}

function pairedMeanings(record: LegacyNameRecord) {
  if (record.meaning.bn.length !== record.meaning.en.length) return undefined;
  return record.meaning.bn.map((bn, index) => ({ bn, en: record.meaning.en[index], sourceIds: [] }));
}

function legacyAdapter(record: LegacyNameRecord, batchId: string): NameRecord {
  const scriptText = record.forms.original ?? record.forms.ar ?? record.forms.fa ?? record.forms.bn ?? record.forms.en;
  return {
    ...record,
    schemaVersion: 1,
    batchId,
    nativeSpelling: record.forms.original ?? record.forms.ar ?? record.forms.fa,
    bengaliSpelling: record.forms.bn,
    latinSpelling: record.forms.en,
    language: "und",
    script: scriptFromText(scriptText),
    meanings: pairedMeanings(record),
    alternativeSpellings: [...record.aliases.bn, ...record.aliases.en, ...record.aliases.ar, ...record.aliases.fa, ...record.aliases.original],
  };
}

function versionedAdapter(record: VersionedNameRecord): NameRecord {
  const aliases = { bn: [], en: record.alternativeSpellings, ar: [], fa: [], original: [] };
  const meaning = { bn: record.meanings.map((sense) => sense.bn), en: record.meanings.map((sense) => sense.en) };
  return {
    ...record,
    schemaVersion: 2,
    forms: { bn: record.bengaliSpelling, en: record.latinSpelling, original: record.nativeSpelling },
    meaning,
    aliases,
    kind: "single",
    tags: [],
    relatedIds: record.relatedIds,
    combinedMeaningSupported: true,
    usage: [],
    sources: record.sources,
    reviewStatus: record.reviewStatus,
    review: record.review,
    batchId: record.batchId,
    nativeSpelling: record.nativeSpelling,
    bengaliSpelling: record.bengaliSpelling,
    latinSpelling: record.latinSpelling,
    language: record.language,
    script: record.script,
    meanings: record.meanings,
    alternativeSpellings: record.alternativeSpellings,
  };
}

export function adaptDictionaryRecord(record: ParsedDictionaryRecord, legacyBatchId = "legacy") {
  return isVersionedNameRecord(record) ? versionedAdapter(record) : legacyAdapter(record, legacyBatchId);
}
