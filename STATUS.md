# Name Era status

Updated: 2026-12-24

## Recovery and isolation

- Authorized project root: `E:\hobby project\Name-Era`.
- Exact path verified with case-insensitive comparison.
- Independent Git root verified as `E:\hobby project\Name-Era` after `git init`.
- The parent `E:\` repository was not staged, committed, cleaned, reconfigured, or otherwise changed.
- `E:\AGI` and AURELIS were not accessed. Port 8080 and unrelated processes were left alone.
- Node `v24.22.3`, npm `11.19.1`; port `127.0.0.1:3000` was available at preflight.
- `error.md` was amended only with the owner-authorized dedicated nested-Git exception; all other specification text remains governing.

## Phase progress

- [x] Phase 0 — workspace boundary, nested Git exception, AGENTS.md and status tracking.
- [x] Phase 1 — strict Next.js foundation, App Router, TypeScript, Tailwind, Zod, Fuse.js, Vitest, Playwright and local scripts.
- [x] Phase 2 — validated source records, bibliography, review-state filtering, alias collision reporting and compound-name model.
- [x] Phase 3 — Bangla/English interface, multi-script search, exact/prefix/meaning ranking, lazy fuzzy suggestions, explore, details, analyze and navigation routes.
- [x] Phase 4 — local favourites/preferences, privacy copy, Canvas PNG cards, native share/download fallback, no tracking or raw full-name persistence.
- [x] Phase 5 — validation, tests, browser checks, production build, local HTTP verification and handoff documentation.

## Data state

- 16 source-checked records across Arabic, Bengali, Persian and Sanskrit files.
- 0 human-reviewed records; publication is intentionally blocked.
- 0 drafts in the public data loader; `data/drafts/` is excluded.
- 2 documented alias/form collision keys (`মায়া`, `maya`), preserved as candidate lists rather than silently resolved.
- Local dev preview exposes 16 source-checked records with a visible review-pending banner.
- Default production index has `preview:false`, `entries:0`, `publicationBlocked:true`; `/search-index.preview.json` is not produced by the production build.

## Verification

- `npm run validate:data` — passed; reports the intentional publication block and collisions.
- `npm run build:index` — passed; wrote 0 reviewed public records in production mode.
- `npm run lint` — passed with zero warnings.
- `npm run typecheck` — passed.
- `npm run test` — passed: 4 files, 15 tests.
- `npm run test:e2e` — passed: 6 Chromium tests, including desktop and 360px mobile profiles.
- `npm run build` — passed: Next.js 15.5.31 production build, static routes generated.
- Production HTTP check — passed: home/explore 200 with publication-blocked state, reviewed index empty, preview index 404, `/name/noor` 404.
- Dev preview HTTP check — passed: home 200, preview index 16 entries, `/name/noor` 200.
- Performance, LCP, CLS, Lighthouse and exact/fuzzy timing targets remain unmeasured; no benchmark claims are made.

## Current handoff

- Local preview: `http://127.0.0.1:3000`
- Current process: dev preview with source-checked records and review-pending banner.
- For a production-safe run: stop the dev server, run `npm run build`, then `npm run start`.
- External publication/deployment was not performed.

## Phase 7 — global multilingual architecture

- [x] Read-only compatibility audit completed before implementation.
- [x] Existing 16 dictionary records preserved through a version 1 adapter; no dictionary JSON was modified.
- [x] Added version 2 universal schema with batch ID, BCP 47 language, ISO 15924 script, paired senses, optional owner fields and passthrough compatibility.
- [x] Added read-only external JSON batch validator with explicit file/directory input, duplicate/collision/reference/cycle checks and import summaries.
- [x] Added explicit reviewed-transliteration configuration hooks, script-aware result metadata, RTL/LTR isolation, long-name wrapping and broader Unicode fallbacks.
- [x] Added synthetic-only benchmark script and Phase 7 documentation/schema files.

## Phase 7 verification

- `npm run validate:data` — passed: 16 records, schema version 1, 0 drafts, 16 source-checked, 0 human-reviewed; two alias collisions and four related-graph cycle warnings reported.
- `npm run dictionary:validate -- --input "data/names"` — passed.
- `npm run lint` — passed with zero warnings.
- `npm run typecheck` — passed.
- `npm run test` — passed: 6 files, 22 tests.
- `npm run test:e2e` — passed: 8 Chromium tests across desktop/mobile on isolated port 3001.
- `npm run build` — passed: Next.js 15.5.31 production build with 13 static routes.
- `npm run benchmark` — passed with bounded synthetic fixtures; fuzzy work stopped above 10,000 records.
- Preserved local HTTP checks — passed: `http://127.0.0.1:3000/` 200, preview index 16 entries, production index 0 entries, `/name/noor` 200.

## Phase 7 recovery notes

- The first browser run encountered `EADDRINUSE` because the preserved port-3000 process was reused; Playwright was made port-selectable and the final `npm run test:e2e` passed on isolated port 3001.
- A production build briefly overlapped the preserved dev process and corrupted its shared `.next` cache. Only the verified Name Era process tree was restarted; final port-3000 homepage and `/name/noor` checks returned 200. Source and dictionary integrity remained unchanged.

## Phase 7 dictionary integrity

The four pre-change SHA-256 checksums are recorded in `PHASE7_REPORT.md`. Post-change checksums were identical for `arabic.json`, `bengali.json`, `persian.json`, and `sanskrit.json`.

## Phase 7 limitations

- No real external owner batch was available; v2 import behavior is covered by isolated synthetic tests only.
- Current legacy records have `language: "und"`; no language was inferred from origin or script.
- No transliteration mappings were invented.
- Exact/reverse search remain linear; at 100,000 synthetic entries exact search measured about 1.111 seconds. Fuzzy search above 10,000 was not run under the modest-resource guard.
- Four existing related-record cycles are reported and remain unchanged for owner review.

## Remaining work

- Human editorial review and promotion of records, starting with the actual reviewer/date/source-locator metadata.
- Grow the reviewed corpus toward the 100-name prototype target.
- Measure warm exact/fuzzy search, LCP, CLS and Lighthouse on a documented device.
- Add further reviewed origins and richer source coverage only when evidence and editorial capacity support it.

## Phase 8 — production isolation, search and multilingual correctness

- [x] Attempted to read the authorized external package first. `E:\hobby project\Name-Era-Phase8` and its requested specification/batch files were unavailable; no external or hold content was imported.
- [x] Completed the independent compatibility validation of the existing 16 records without changing dictionary content.
- [x] Added a centralized production publication guard requiring both human-review status and reviewer metadata; production remains empty and the source-checked preview remains explicit.
- [x] Added normalized exact/reverse lookup maps and per-index Fuse caching while preserving deterministic prefix behavior and explicit transliteration configuration.
- [x] Corrected Arabic normalization coverage for extended marks in `08D3–08FF` and added a regression test.
- [x] Standardized bilingual language/script, compound and pending-suggestion labels in result and detail UI.
- [x] Ran bounded generated-corpus performance benchmarks and recorded them in `PHASE8_BENCHMARK_REPORT.md`.
- [x] Added `PHASE8_REPORT.md` and `PHASE8_AUDIT_SUMMARY.json` for recovery and handoff.

## Phase 8 verification

- `npm run validate:data` — passed: 16 records, 16 source-checked, 0 human-reviewed; two collision keys and four cycle warnings remain reported.
- `npm run dictionary:validate -- --input data/names` — passed: 16 records.
- External batch validation — not run: the exact authorized external package and `Name-Era-v2-drafts.json` were unavailable; expected combined count 56 remains unverified.
- `npm run lint` — passed with zero warnings.
- `npm run typecheck` — passed.
- `npm run test` — passed: 6 files, 23 tests.
- `npm run test:e2e` — passed: 8 desktop/mobile browser tests on isolated port 3001, including RTL rendering.
- `npm run build` — passed: Next.js 15.5.31 production build with 13 static routes.
- Production HTTP smoke — passed on isolated port 3002: home/index 200, production index 0 entries and publication blocked, preview endpoint 404, `/name/noor` 404.
- `npm run benchmark` — passed: generated-only measurements through 100,000 records; fuzzy work guarded above 10,000.
- Final local HTTP checks — passed: `/`, `/search-index.json`, `/search-index.preview.json` and `/name/noor` returned 200 on `http://127.0.0.1:3000`.
- Dictionary hashes — unchanged for all four original JSON files; no records were approved, merged, rewritten or published.

## Phase 8 limitations

- The external Phase 8 specifications and 40-record batch were unavailable, so the owner-specific compatibility audit and combined 56-record validation remain pending.
- Benchmarks use synthetic records and do not substitute for measurements on the missing owner batch or a production device.
- Prefix matching remains a normalized linear scan; fuzzy search remains capped at 10,000 records by design.
- No transliteration mappings or legacy language/origin values were fabricated, and no external deployment was performed.

## Phase 8.2 — celestial zodiac background integration

- [x] Confirmed the exact requested source path was unavailable, then selected only the clearly matching `E:\DOWNLOADS\Luminous ivory zodiac atlas.png` fallback after visual inspection; the owner-provided source remains unchanged.
- [x] Captured baseline light/dark desktop/mobile screenshots and foreground geometry before editing.
- [x] Replaced only the homepage hero stripe usage with a decorative, accessibility-excluded background layer using optimized desktop/mobile WebP assets and CSS-only light/dark treatments.
- [x] Verified responsive rendering and layer invariants at all ten requested viewport sizes in both themes.
- [x] Captured matching after screenshots and confirmed heading, search-panel and primary-CTA geometry stayed identical at 1366 × 768 and 390 × 844.
- [x] Ran data validation, index generation, lint, typecheck, unit tests, isolated-port e2e tests and production build; restored the source-checked dev preview afterward.
- [x] Created `PHASE8_2_REPORT.md` and the review evidence under `artifacts/phase8.2/`.

## Phase 8.2 verification

- Optimized assets: desktop 1920 × 817 WebP, 262,650 bytes; mobile 900 × 736 WebP, 98,302 bytes. Both performance targets passed.
- `npm run validate:data` — passed: 16 source-checked records, 0 human-reviewed records; existing collisions/cycles remain documented and publication remains blocked.
- `npm run lint` — passed with zero warnings.
- `npm run typecheck` — passed.
- `npm run test` — passed: 6 files, 23 tests.
- `npm run test:e2e` — passed: 8 Chromium tests on isolated port 3001.
- Targeted Chrome journeys — passed: search, unknown result, language/theme, favorites, full-name analysis and card generator.
- `npm run build` — passed: Next.js 15.5.31 production build with 13 static routes.
- Production start smoke — passed: home and production index 200; preview index and unreviewed name route absent.
- Final dev preview — `http://127.0.0.1:3000/` 200 with 16-entry source-checked preview index.
- Dictionary hashes remain identical to the Phase 8 values; no dictionary records or review states changed.

## Phase 8.2 recovery notes

- The first targeted browser journey ran after the production `build:index` gate had replaced the preview index and correctly failed to find a search result. `npm run build:index:preview` restored the documented local preview, and the complete targeted journey then passed.
- The task-owned port-3000 dev server was stopped only for the shared `.next` production build, then restarted and verified. No unrelated process, port 8080 service, parent repository, `E:\AGI` or AURELIS was accessed.
- The 320px viewport retains a pre-existing 4px document overflow; the same overflow reproduces when the new background layer and stacking classes are removed, so Phase 8.2 introduced no geometry overflow.

## Phase 8.2 handoff

- Local preview: `http://127.0.0.1:3000/`
- Review report: `PHASE8_2_REPORT.md`
- Review evidence: `artifacts/phase8.2/`
- Review ZIP: `E:\DOWNLOADS\Name_Era_Celestial_Review.zip` (created after final packaging verification)
- No external publishing, deployment, commit or push was performed.
