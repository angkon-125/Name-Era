# Name Era — Phase 8 Engineering Report

Date: 2026-12-23  
Authorized application root: `E:\hobby project\Name-Era`  
External review package: `E:\hobby project\Name-Era-Phase8`

## Outcome

Phase 8 engineering work that could be completed from the authorized application root is complete. The application remains AI-free, backend-free, local-first and publication-safe. The original 16 dictionary records were preserved byte-for-byte. Production output contains zero records because no record is human-reviewed; the local development preview contains the same 16 source-checked records and is visibly review-pending.

The external Phase 8 package was unavailable at the exact requested path. `Phase8-review.md`, `Codex-Phase8.md` and `batch/Name-Era-v2-drafts.json` could not be read because `E:\hobby project\Name-Era-Phase8` does not exist in this environment. Therefore the independent external-batch check and the expected 56-record combined validation were not performed and are not claimed as passing. No hold directory was imported or inspected.

## Compatibility audit

The existing application corpus was validated independently before the engineering changes:

- 16 records across `data/names/arabic.json`, `bengali.json`, `persian.json` and `sanskrit.json`.
- Schema version 1: 16 records.
- Review states: 16 `source-checked`, 0 `human-reviewed`, 0 drafts in the application loader.
- Two known alias/form collisions (`maya` and `মায়া`) remain candidate lists.
- Four existing related-record cycle warnings remain unchanged for owner review.
- `npm run dictionary:validate -- --input data/names` passed.

The external batch was not available, so the following command is the documented next integration check when the owner supplies the package. It validates both inputs read-only and does not import them:

```bash
npm run dictionary:validate -- --input "data/names" --input "E:\hobby project\Name-Era-Phase8\batch\Name-Era-v2-drafts.json"
```

The expected combined count of 56 is recorded as an expectation only; it was not verified.

## Data integrity and isolation

The four original dictionary files have identical pre- and post-change SHA-256 hashes:

| File | SHA-256 |
| --- | --- |
| `data/names/arabic.json` | `16832FE75CBAC225CF8F82A648971FEC0DA9BFEAFC01EE1B09198F2A6CF85897` |
| `data/names/bengali.json` | `DD85A2EFACC9D28EF08E2E99BC1BA8298A4BFC4586C68B455FD9E3DAE97CEFE3` |
| `data/names/persian.json` | `2A7445F0B912B84045AE3B23C330CF0740B687854DF2FBBE951CD23AA6819D39` |
| `data/names/sanskrit.json` | `1593BE883DDCA12E527E51A8F9686945778601D1E49431DC5268B58733C48F3B` |

Production selection now flows through `src/lib/data/publication.ts`, which requires both `reviewStatus === "human-reviewed"` and non-empty reviewer metadata. The production build generated `public/search-index.json` with `entries: 0`, `preview: false` and `publicationBlocked: true`. The explicit preview build generated `public/search-index.preview.json` with 16 entries and `preview: true`.

No dictionary record was generated, translated, researched, approved, merged, rewritten or published. No external package file was modified.

## Engineering changes

### Search performance

- Added a per-index `WeakMap` lookup cache in `src/lib/search/index.ts`.
- Normalized candidate fields once per index instead of recomputing them for each exact, reverse-meaning and prefix comparison.
- Added maps for exact name, Arabic exact name, exact meaning and Arabic exact meaning lookups while retaining deterministic prefix ordering.
- Added a per-index lazy Fuse cache in `src/lib/search/fuzzy.ts`; the Fuse instance is built once and reused for the index.
- Preserved explicit transliteration mappings and the existing fuzzy resource guard.

### Arabic normalization

Arabic combining marks in the `08D3–08FF` range are now removed alongside the existing harakat ranges. Arabic-script detection also covers Arabic Supplement, Arabic Extended-A, presentation forms and compatibility forms. A regression test covers an extended Arabic mark in `ن\u08F0ور` and confirms normalization to `نور`.

### Multilingual and bilingual UI behavior

- Search continues to normalize Bengali, Latin, Arabic and mixed-script input without inventing transliterations.
- Result and detail cards now use the bilingual copy catalog for compound labels, language/script context and pending suggestion disclaimers.
- Language/script labels use a shared helper and retain an explicit pending label when metadata is unavailable.
- Existing RTL/LTR isolation and long-name wrapping remain in place.

## Validation completed

- `npm run validate:data` — passed: 16 records; publication blocked as intended.
- `npm run dictionary:validate -- --input data/names` — passed: 16 records.
- `npm run lint` — passed with zero warnings.
- `npm run typecheck` — passed.
- `npm run test` — passed: 6 files, 23 tests.
- `npm run test:e2e` — passed: 8 browser tests across Chromium desktop/mobile, including RTL rendering, on isolated port 3001.
- `npm run build` — passed: Next.js 15.5.31 production build with 13 static routes.
- Production HTTP smoke — passed on isolated port 3002: `/` 200, `/search-index.json` 200 with 0 entries, `/search-index.preview.json` 404 and `/name/noor` 404 as expected for an unpublished production corpus.
- `npm run benchmark` — passed using generated-only fixtures with the fuzzy benchmark capped at 10,000 records.
- Local preview HTTP — passed: `/`, `/search-index.json`, `/search-index.preview.json` and `/name/noor` each returned HTTP 200 on port 3000.

The first production-start attempt was intentionally not counted: the preceding browser run had replaced the shared `.next` directory with a development state, so `next start` reported no production build. The exact Name Era process tree was stopped, `npm run build` was rerun without a concurrent server, and the final production smoke check above passed. No unrelated process was stopped.

## Remaining limitations

- The external Phase 8 review specifications and 40-record v2 batch were unavailable, so external-only validation and the combined 56-record validation remain pending.
- The hold directory was not imported; there is no claim about its contents.
- The benchmark uses synthetic records and measures algorithmic behavior, not a real 56-record owner batch or a production device profile.
- Prefix matching still scans the normalized index, and fuzzy search remains guarded above 10,000 records.
- No real transliteration mappings were added, and no language/origin values were inferred for legacy records.
- Human editorial review, reviewer metadata and external publication remain intentionally out of scope.

## Local handoff

Working local preview: [http://127.0.0.1:3000](http://127.0.0.1:3000)

The current server is a source-checked development preview. For a production-safe local run, stop the preview, run `npm run build`, then run `npm run start`. External deployment and publication were not performed.
