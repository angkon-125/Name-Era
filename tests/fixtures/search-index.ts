import type { SearchIndexEntry } from "@/lib/search/index";

export const fixtureIndex: SearchIndexEntry[] = [
  {
    id: "noor-ar-001", slug: "noor", forms: { bn: "নূর", en: "Noor", ar: "نُور" }, aliases: { bn: ["নুর"], en: ["Nur", "Nour"], ar: ["نور"], fa: [], original: [] }, origin: ["Arabic"], kind: "single", meaning: { bn: ["আলো"], en: ["light"] }, tags: ["light", "আলো"], usage: ["given-name"], searchable: ["নূর", "noor", "نور", "নুর", "nur", "nour", "light", "আলো"],
  },
  {
    id: "maya-bn-001", slug: "maya-bengali", forms: { bn: "মায়া", en: "Maya" }, aliases: { bn: ["মায়া"], en: ["Maya"], ar: [], fa: [], original: [] }, origin: ["Bengali"], kind: "single", meaning: { bn: ["মমতা"], en: ["affection"] }, tags: ["affection"], usage: ["given-name"], searchable: ["মায়া", "maya", "মায়া", "মমতা", "affection"],
  },
  {
    id: "maya-sa-001", slug: "maya-sanskrit", forms: { bn: "মায়া", en: "Maya", original: "माया" }, aliases: { bn: ["মায়া"], en: ["Maya"], ar: [], fa: [], original: ["माया"] }, origin: ["Sanskrit"], kind: "single", meaning: { bn: ["ভ্রম"], en: ["illusion"] }, tags: ["illusion"], usage: ["given-name"], searchable: ["মায়া", "maya", "माया", "মায়া", "ভ্রম", "illusion"],
  },
  {
    id: "abdul-rahman-ar-001", slug: "abdul-rahman", forms: { bn: "আব্দুর রহমান", en: "Abdul Rahman", ar: "عبد الرحمن" }, aliases: { bn: ["আবদুর রহমান"], en: ["Abdur Rahman"], ar: ["عبدالرحمن"], fa: [], original: [] }, origin: ["Arabic"], kind: "compound", meaning: { bn: ["combined gloss not claimed"], en: ["No sourced combined gloss"] }, tags: ["compound"], usage: ["compound-name"], searchable: ["আব্দুর রহমান", "abdul rahman", "عبد الرحمن", "আবদুর রহমান", "abdur rahman", "عبدالرحمن", "compound"],
  },
];
