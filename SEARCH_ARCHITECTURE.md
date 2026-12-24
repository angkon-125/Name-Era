# Name Era Search Architecture

## Data path

Project records are parsed through the versioned Zod contract, adapted to a runtime-compatible record, and converted into a static search index. The browser loads one same-origin JSON index: the source-checked preview index in development and the human-reviewed index outside development.

## Normalization

- All input is NFC-normalized, trimmed, and whitespace-collapsed.
- Case folding is language-aware when an entry language is known; legacy records use `und` and retain the safe default.
- Bengali characters and combining marks are preserved.
- Arabic handling removes only the configured optional mark range and tatweel.
- Text is never transliterated by heuristic or silently rewritten.

## Candidate fields

Each entry can search forms, aliases, native spelling, alternative spellings, Bengali/English meanings, and tags. An entry also carries optional language, ISO script, batch, schema, and native-spelling metadata so a shared Roman spelling can render multiple candidates without collapsing them.

## Ranking

1. Exact form/alias/native match: score `0`.
2. Explicit reviewed transliteration mapping: score `5`.
3. Exact meaning/tag: score `10`.
4. Name prefix: score `20 + remaining length`.
5. Meaning/tag prefix: score `30`.
6. Fuse.js suggestion fallback: score `100 + Fuse score`.

Results are deterministically sorted by score and record ID. Alias collisions remain multiple candidates.

## Transliteration policy

The engine accepts an explicit `TransliterationMapping` configuration with `status: "reviewed"` and `sourceId`. The default mapping list is empty because no new mappings may be invented during engineering. A mapping produces a labeled `transliteration` result, not an exact verified identity. Multiple records sharing the mapped spelling remain visible.

## Full names and unknowns

Full-name analysis checks a whole exact phrase, then finds the longest exact space-separated segment at each position. Compound records stay intact, ambiguous candidates remain ambiguous, and unknown tokens remain visible. It does not infer new compounds or use fuzzy matching to claim an identity.

## International text behavior

Search and analysis inputs use `dir="auto"` and preserve IME composition boundaries. Arabic and Hebrew displays use RTL plus Unicode isolation; other script classes use LTR system fallbacks. Long names use wrapping/overflow-safe styles. No remote fonts are loaded.
