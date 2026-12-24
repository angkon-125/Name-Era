# Name Era · নেম এরা

Every name has a story. · প্রতিটি নামের পেছনে আছে একটি গল্প।

Name Era is a mobile-first, local-first name dictionary for Bangladesh. It supports Bangla, Latin, Arabic and mixed-script input, keeps ambiguous candidates visible, and links each displayed claim to a source record.

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). The dev script validates data and builds a clearly labelled source-checked preview index. It uses only project-local dependencies and binds to loopback port 3000.

For local-only editorial review, run `npm run editor` and open [http://127.0.0.1:3100](http://127.0.0.1:3100). The dashboard reads the application corpus and, when available, the owner-supplied batch as immutable inputs. Decisions are stored separately under the ignored `tools/dictionary-editor/.local/` directory. It is not part of the public Next.js routes or deployment output.

The production-safe build is:

```bash
npm run build
npm run start
```

`npm run build` filters to `human-reviewed` records only. The current prototype has no such records, so the public index is intentionally empty and publication is blocked. This is visible in the UI rather than being hidden. Do not set `NAME_ERA_PREVIEW=1` for a public build.

## Quality commands

```bash
npm run validate:data
npm run build:index
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run dictionary:validate -- --input "<path>"
npm run editor:typecheck
npm run test:editor
npm run editor:release -- --dry-run --input "<approved-batch.json>"
npm run benchmark
npm run build
```

`test:e2e` uses an isolated local port 3001 by default so it does not interfere with the preserved preview on port 3000. It needs an installed Playwright browser. If that browser is unavailable, report the check as unavailable rather than passing it by assumption.

## Add a name

1. Add a UTF-8 record to the appropriate `data/names/*.json` file. Keep the permanent ID and lowercase slug stable.
2. Include Bengali and English glosses, display forms, documented aliases, origin, usage, tags, related IDs and precise source locators.
3. Use `source-checked` for a local preview. Keep drafts in `data/drafts/`; that directory is never imported by the application.
4. Run `npm run validate:data`. Duplicate IDs/slugs, missing bilingual glosses, broken related IDs and invalid source URLs fail the check. Alias collisions are reported as candidate lists.
5. Complete the human editorial checklist before changing a record to `human-reviewed`: verify each claim, confirm name use separately from lexical meaning, record the actual reviewer/date/locator/supported claims, and re-run all checks.

## Validate an external batch

The owner may validate an external JSON file or directory without importing it:

```bash
npm run dictionary:validate -- --input "E:\path\to\owner-batch.json"
```

Validation is read-only. It reports schema versions, duplicate IDs/slugs, alias collisions, missing paired translations or sources, broken relationships, cycles and review counts. It never merges, approves or publishes content.

## Architecture

- `src/app/` contains App Router routes, metadata, sitemap, robots and accessible missing-page state.
- `src/components/` contains search, detail, explore, analyzer, favourites, controls and card UI.
- `src/lib/search/` contains Unicode normalization, exact/prefix/meaning ranking, lazy Fuse fuzzy suggestions and compound segmentation.
- `src/lib/data/` contains the versioned Zod record contracts, backward-compatible adapter, read-only batch validator and reviewed/source-checked selection.
- `tools/dictionary-editor/` contains the loopback-only editorial dashboard, separate decision state and deterministic local release tooling. See `DICTIONARY_RELEASE_GUIDE.md`.
- `src/lib/storage/` contains guarded opt-in local preferences and favourites.
- `schemas/dictionary.schema.json` is the machine-readable universal dictionary contract.
- `DICTIONARY_SCHEMA.md`, `DICTIONARY_IMPORT_GUIDE.md`, `SEARCH_ARCHITECTURE.md`, `BENCHMARK_REPORT.md` and `PHASE7_REPORT.md` document the global architecture.
- `data/names/` contains source-checked prototype records; `data/drafts/` is excluded.
- `data/sources/` contains bibliography and reuse notes.
- `public/search-index.json` is generated and contains only reviewed records by default.

## Phase 8 engineering notes

- Production selection is centralized in `src/lib/data/publication.ts`; both human-review status and reviewer metadata are required before a record enters the public index.
- Search prepares normalized fields once per index and caches exact/reverse lookup maps. Fuzzy Fuse instances are cached per index, while fuzzy benchmarking stops above 10,000 generated records under the resource guard.
- Arabic normalization removes the extended combining-mark range `08D3–08FF` and recognizes the corresponding Arabic script blocks.
- Result/detail language and script context uses the shared bilingual copy catalog. Missing metadata remains visibly pending.
- `PHASE8_REPORT.md`, `PHASE8_BENCHMARK_REPORT.md` and `PHASE8_AUDIT_SUMMARY.json` record the compatibility boundary, measurements and unavailable external integration checks.

No raw full-name analysis input is sent to a server or stored. Cards are rendered locally with Canvas and support 1080×1080 and 1080×1920 PNGs.

## Editorial checklist

- [ ] Each gloss has a source URL and locator.
- [ ] The source supports the exact claim, not only a similar word.
- [ ] Name usage is distinguished from dictionary meaning.
- [ ] Original script is shown only when documented; no spelling is fabricated.
- [ ] Disputed readings remain separate.
- [ ] No personality, popularity, lucky number, religious-status or gender claim was added without evidence.
- [ ] Aliases and collisions are reviewed as candidate lists.
- [ ] Related IDs resolve.
- [ ] Human reviewer metadata is real and complete before public promotion.

## Current limitations and handoff

The prototype contains a small source-checked preview dataset, not the 100 reviewed-name target. Human editorial review, a larger owner-supplied corpus, real transliteration mappings, device benchmarks and Lighthouse runs remain pending. Phase 7 synthetic benchmarks are documented separately and never enter production data. No external deployment or publication has been performed. The release procedure in `error.md` is intentionally out of scope for this run.
