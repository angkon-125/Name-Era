# Name Era — Phase 12 report

## Outcome

Phase 12 engineering work is complete on `feature/dictionary-management`. The project now has a manifest-driven production dictionary boundary, a privacy-safe approved-record projection, explicit release commands, local rollback preparation, dashboard release management, and correction overlays. The application remains publication-blocked by design: the production manifest is empty and no real record was approved, prepared, published, deployed, committed, pushed or merged.

The governing `error.md` specification and existing Phase 11 editorial records were preserved. The independent nested repository at `E:\hobby project\Name-Era` was the only project workspace used.

## Integrity and corpus state

- Owner batch: `E:\DOWNLOADS\Name-Era-111-drafts.json` was read-only and matched the requested SHA-256 `aacbaf24feef2be1f4665e536c747c66a15a695ec7ea14b5d946b423e20cd3c8`.
- Combined validation: 127 valid records across 5 JSON files; schema versions 1/2 = 16/111; 111 draft, 16 source-checked, 0 human-reviewed; no duplicate IDs/slugs, missing translations, missing sources or broken references.
- Existing alias candidates remain visible (`hana`, `মায়া`, `maya`, `হানা`); no ambiguous names were merged.
- Existing relationship warnings are classified: reciprocal related-name links are valid relationship information, while component dependency cycles are blocking. The combined corpus had 5 related cycles, all reciprocal pairs, and 0 component dependency cycles.
- Application dictionary hashes remain unchanged:
  - `data/names/arabic.json`: `16832fe75cbac225cf8f82a648971fec0da9bfeafc01ee1b09198f2a6cf85897`
  - `data/names/bengali.json`: `dd85a2efacc9d28ef08e2e99bc1ba8298a4bfc4586c68b455fd9e3dae97cefe3`
  - `data/names/persian.json`: `2a7445f0b912b84045ae3b23c330cf0740b687854df2fbb951cd23aa6819d39`
  - `data/names/sanskrit.json`: `1593be883ddca12e527e51d1e49431dc5268b58733c48f3b`

No source JSON was changed.

## Production release architecture

- `data/releases/manifest.json` is the deterministic, versioned production entry point. Its current `activeVersion` is `null` and `releases` is empty.
- `data/releases/approved/` is the approved-data directory and is intentionally empty.
- `src/lib/data/records.ts` loads only the active manifest release in production. Local preview behavior still uses the existing source-checked application corpus.
- `src/lib/data/publication.ts` creates a public projection that removes private reviewer identities, private notes, correction history, local paths, machine information and editor-only fields. Public source attribution, supported claims and review date remain.
- `schemas/release-manifest.schema.json` and `src/lib/data/release-manifest.ts` define the manifest contract.
- `next.config.ts` traces manifest and approved-data files so a clean Vercel/Next build does not depend on dashboard state or external batches.

Adding a reviewed batch is now a manifest/data operation performed by the explicit prepare command; it does not require a manual TypeScript source edit. An empty manifest remains a valid but publication-blocked production state.

## Release commands

The following commands were added. Validation, dry run, verification and history inspection are read-only. Preparation and rollback require exact confirmation strings and never commit, push, deploy or publish:

```text
npm run dictionary:release:validate
npm run dictionary:release:dry-run
npm run dictionary:release:prepare -- --version <version> --confirm "PREPARE <version>"
npm run dictionary:release:verify
npm run dictionary:release:list
npm run dictionary:release:rollback -- --version <version> --confirm "ROLLBACK <version>"
```

Preparation without confirmation was exercised with the blocked application corpus and refused before writing. The manifest remained empty afterward.

## Dashboard and correction workflow

The local dashboard now includes Release Management metrics for inventory, approved/pending records, correction queue, release-ready records, blocked reasons, current candidate hash, production history and changes since the previous release. Dry run is read-only; production preparation requires a version and a second exact confirmation. There is no bulk approval action.

Correction proposals are stored only in ignored local state under `tools/dictionary-editor/.local/`. They can propose Bengali, Latin and original spellings, paired meanings, alternative spellings, source references, language and origin metadata. The source JSON remains immutable. Applying an overlay changes the effective record fingerprint, removes its effective review status and makes any previous approval stale until fresh human review.

Evidence screenshots:

- [Light dashboard](artifacts/phase12/dashboard-light.png)
- [Dark dashboard](artifacts/phase12/dashboard-dark.png)

## Verification

| Check | Result |
|---|---|
| `npm run validate:data` | Passed: 16 application records; publication blocked as designed |
| Combined `npm run dictionary:validate -- --input data/names --input E:\DOWNLOADS\Name-Era-111-drafts.json --json` | Passed: 127 valid records |
| `npm run dictionary:release:verify` | Passed: empty manifest valid and publication-blocked |
| `npm run dictionary:release:prepare` without confirmation | Refused before write, as designed |
| `npm run build:index` | Passed: 0 production entries; source-checked preview restored afterward |
| `npm run lint` | Passed with zero warnings |
| `npm run typecheck` | Passed |
| `npm run editor:typecheck` | Passed |
| `npm run test` | Passed: 8 files, 33 tests |
| `npm run test:e2e` | Passed: 8 Chromium tests on isolated port 3001 |
| `npm run test:editor` | Passed: 2 Chromium dashboard tests on isolated port 3101 |
| Isolated `next build` | Passed: 13 static routes in `.next-phase12-build`; temporary cache removed |
| Isolated `next start` smoke | Passed on port 3002: home 200, production index 200/0 entries, preview index 404 |
| Preserved local preview | Passed on `http://127.0.0.1:3000/`: home 200, preview index 200/16 entries |
| Public-artifact privacy scan | Passed: no owner-batch path, reviewer test identity, private notes or correction-state markers found |
| `npm run benchmark` | Passed with generated-only corpus and the existing fuzzy resource guard |

## Synthetic release coverage

`tests/unit/release-pipeline.test.ts` passed 5 isolated tests covering:

- one and multiple approved records with public privacy projection;
- mixed approval states, invalid bibliography IDs, missing translations and duplicate IDs;
- meaning-to-source links and modified approval fingerprints;
- reciprocal related links, component dependency cycles and broken relationships;
- empty output, deterministic hashes, version history and local rollback.

Synthetic files use temporary directories and never enter `data/releases/` or the deployed website.

## Limitations and next owner action

- There are still 0 human-reviewed production records. The owner must perform real editorial review before any candidate can become non-empty.
- Strict production validation also requires paired legacy meanings and known bibliography references; existing legacy records with unequal meaning arrays remain unchanged and are correctly blocked until editorial correction.
- The dashboard intentionally has no authentication layer; it is for the human owner on loopback only.
- LCP, CLS, Lighthouse and production-device search benchmarks remain unmeasured. The benchmark report below is synthetic and does not substitute for those measurements.
- No external publication, Vercel deployment, GitHub operation or public submission flow was performed.

The next safe action is human review of individual records, followed by a read-only dry run. This Phase 12 run stops before real-world publication.

## Review bundle

Created `E:\\DOWNLOADS\\Name_Era_Phase12_Review.zip` from an explicit allowlist of source code, release tooling, tests, schemas, the empty release manifest, Phase 12 screenshots and documentation. The archive excludes `node_modules`, build output, Git metadata, the real dictionary corpus, the owner-supplied batch, editor state and secret files. No external publication or deployment was performed.
