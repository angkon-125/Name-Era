# Name Era — Phase 7 Global Multilingual Architecture Report

Status: completed locally. This phase made engineering-only changes under `E:\hobby project\Name-Era`; it did not research, generate, translate, approve, merge, publish, or deploy dictionary content.

## Isolation and compatibility audit

- Verified independent Git root: `E:\hobby project\Name-Era`.
- Existing application root, parent repository, `E:\AGI`, AURELIS, and port 8080 were left outside the task scope.
- The owner-referenced external pilot directory was absent; the attached specification explicitly authorized execution without it.
- The four existing dictionary files were checksummed before changes and after changes. All hashes remained identical.
- Existing application behavior remains based on 16 source-checked records, 0 human-reviewed records, and an intentionally blocked production publication state.
- The compatibility audit found legacy records with Bengali/English display forms and meaning arrays, but without explicit batch, BCP 47 language, ISO 15924 script, or schema-version fields. Several legacy meaning arrays have different Bengali and English lengths, so the adapter does not fabricate pairings.

## Implemented architecture

### Versioned dictionary schema

- Added a strict version 2 owner-supplied schema with permanent ID, stable slug, batch ID, native/Bengali/Latin spellings, BCP 47 language, ISO 15924 script, free-form origin values, paired Bengali/English senses, alternatives, pronunciation fields, optional gender/cultural/religious fields, relationships, sources, review metadata, and `schemaVersion`.
- Kept the existing JSON contract as version 1 and added a non-destructive adapter. Existing records are loaded with `schemaVersion: 1`, `language: "und"`, and a conservative script inference from the already documented forms. No editorial field is rewritten.
- Both Zod schemas use passthrough objects so owner-supplied fields are not silently stripped.
- Added machine-readable JSON Schema at `schemas/dictionary.schema.json`.

### Read-only import and validation engine

`src/lib/data/importer.ts` supports explicit JSON files and recursive directories, array batches and `{ batchId, schemaVersion, records }`/`entries` envelopes. It reports schema-version errors, record-level validation errors, duplicate IDs/slugs, alias/form collisions, missing paired translations and sources, broken relationships, cycles, mixed-schema batches, batch identity conflicts, and review-state counts.

The importer never writes input files and never merges, approves, or publishes records. The command is:

```bash
npm run dictionary:validate -- --input "<file-or-directory>"
```

The existing `npm run validate:data` command remains as a compatibility alias for the project dictionary directory.

### Deterministic multilingual search

- NFC normalization and language-aware case handling are retained.
- Arabic diacritic/tatweel handling remains conservative; Bengali characters and combining marks are preserved.
- Forms, aliases, native spelling, alternatives, meanings, and tags are indexed without collapsing distinct candidates.
- Reviewed transliteration mappings are supported through an explicit configuration type. The default mapping set is empty, and mappings require `status: "reviewed"` plus a source ID; approximate spellings are never silently treated as verified identities.
- Search results now carry optional language, script, batch, schema, and native-spelling metadata. The UI displays language/script context and keeps multiple candidates visible.
- Exact, transliteration, meaning, prefix, fuzzy, reverse-meaning, compound, and unknown-name paths remain deterministic.

### International writing systems and UI safety

- Added script-aware direction helpers for RTL Arabic/Hebrew and LTR scripts.
- Added system-font fallback classes for Bengali, Arabic, Devanagari, Greek, Cyrillic, Hebrew, Han, Hiragana, Katakana, Hangul, Thai, Tamil, and Latin without downloading font families.
- Added `dir="auto"` to search/full-name inputs, explicit RTL attributes for Arabic/Persian displays, Unicode isolation CSS, long-name wrapping, and script/language metadata chips.
- Existing IME composition guards remain active in search and full-name analysis.

### Publication protection

The production filter still selects only `human-reviewed` records. Draft and source-checked records remain excluded from the production index, public metadata, public name pages, sitemap, and production-generated data. The current production index remains intentionally empty; the local preview still exposes the 16 source-checked records with the review-pending state.

### Test isolation

Playwright now accepts `PLAYWRIGHT_PORT`/`PLAYWRIGHT_BASE_URL`; the npm E2E command uses port 3001 by default. This avoids colliding with the preserved Name Era process on port 3000 while keeping the browser tests fully local.

## Recovery notes

- The first browser invocation reused the existing port-3000 process and hit `EADDRINUSE`; the test configuration was made port-selectable and the exact npm command was rerun successfully on isolated port 3001.
- A production build overlapped the preserved development process and briefly left the shared `.next` cache with missing chunk/manifest errors. The exact Name Era process tree was verified, only that tree was restarted, and final port-3000 HTTP checks returned 200 for the homepage and `/name/noor`. Source files and dictionary hashes were unaffected.

## Validation results

- `npm run validate:data` — passed; 16 records, 4 JSON files, schema version 1, same two alias collisions, four existing related-graph cycle warnings, publication blocked as intended.
- `npm run dictionary:validate -- --input "data/names"` — passed.
- `npm run lint` — passed with zero warnings.
- `npm run typecheck` — passed.
- `npm run test` — passed: 6 files, 22 tests.
- `npm run test:e2e` — passed: 8 Chromium tests across desktop and mobile projects, including RTL rendering.
- `npm run build` — passed: Next.js 15.5.31 production build, 13 static routes generated.
- Local HTTP checks — passed on the preserved `http://127.0.0.1:3000`: home 200, reviewed index 0 entries, preview index 16 entries, `/name/noor` 200.
- `npm run benchmark` — passed using isolated synthetic in-memory fixtures only; no fixture was written to dictionary data or production output.

## Original dictionary integrity

| File | SHA-256 before | SHA-256 after |
|---|---|---|
| `data/names/arabic.json` | `16832FE75CBAC225CF8F82A648971FEC0DA9BFEAFC01EE1B09198F2A6CF85897` | identical |
| `data/names/bengali.json` | `DD85A2EFACC9D28EF08E2E99BC1BA8298A4BFC4586C68B455FD9E3DAE97CEFE3` | identical |
| `data/names/persian.json` | `2A7445F0B912B84045AE3B23C330CF0740B687854DF2FBBE951CD23AA6819D39` | identical |
| `data/names/sanskrit.json` | `1593BE883DDCA12E527E51A8F9686945778601D1E49431DC5268B58733C48F3B` | identical |

## Remaining limitations

- No real v2 owner dictionary batch was available, so v2 import was validated with isolated synthetic test files only.
- Current records do not contain authoritative language context; the adapter reports `und` rather than inferring language from script or origin.
- No real transliteration mappings were added. Owner-reviewed mappings remain an explicit future input.
- The application loader still statically imports the four current project batches; the external importer is validation-only and does not merge data.
- Exact and reverse-meaning search remain linear scans. Synthetic exact search reached about 1.111 seconds at 100,000 entries on this machine; fuzzy was intentionally not run above 10,000 entries because of the modest resource limit.
- The current related graph produces four cycle warnings. They are reported, not silently repaired.
- Current production publication remains blocked until the owner supplies genuine human review metadata.

Local preview: [http://127.0.0.1:3000](http://127.0.0.1:3000)
