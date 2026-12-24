# Name Era dictionary release workflow

Phase 11 keeps editorial decisions and release snapshots outside the public Next.js application. The local dashboard listens only on `127.0.0.1:3100` and never writes to `data/names`, `public/`, `.next/` or the owner-supplied JSON.

## Validate one or more approved batches

The validator accepts repeated `--input` arguments. Inputs can be JSON files or directories. Validation is read-only and rejects duplicate IDs/slugs, broken relationships, missing bilingual meanings, missing sources and unsupported schemas.

```bash
npm run dictionary:validate -- --input "path/to/approved-batch-a.json" --input "path/to/approved-batch-b.json"
```

## Dry-run a release

Release tooling requires every candidate record to be `human-reviewed` with complete review metadata. A dry run writes nothing:

```bash
npm run editor:release -- --dry-run --input "path/to/candidate-a.json" --input "path/to/candidate-b.json"
```

The report includes the deterministic content SHA-256, batch identities, duplicate checks, review counts and the IDs that block release. Draft and source-checked records are never silently promoted.

## Save a local version

After the owner has produced a reviewed candidate, apply the result only to the ignored local release workspace:

```bash
npm run editor:release -- --apply --version v0.1.0 --input "path/to/candidate-a.json" --input "path/to/candidate-b.json"
```

Snapshots and the `active.json` pointer are written under `tools/dictionary-editor/.local/releases/`. They are not application content and are excluded from Git and the review ZIP.

## Roll back locally

```bash
npm run editor:release -- --list
npm run editor:release -- --rollback v0.0.9
```

Rollback changes only the local active pointer. Publishing still requires a separate owner-approved release process; this phase does not deploy or publish records.

## Dashboard export

The dashboard stores decisions separately from research records. An approval requires an explicit owner action, reviewer identity, review date, supported claims, source locator and an exact `APPROVE <record-id>` confirmation. The export copies only current, explicitly approved records and adds the supplied human-review metadata to the exported copy. Correction requests remain local notes and are not exported.
\n+## Phase 12 production manifest
\n+Production records are discovered through the checked-in `data/releases/manifest.json`, which references versioned public batches under `data/releases/approved/`. The current manifest is intentionally empty (`activeVersion: null`), so production remains publication-blocked while the application corpus has no human-reviewed records. Adding a reviewed batch updates the manifest and approved directory; it does not require a TypeScript source edit.
\n+The production projection retains public source claims, source URLs/locators, supported claims and the date of human review. It removes private reviewer identities, private notes, correction history, local file paths, machine information and editor-only fields. Related IDs pointing to records outside the approved set are filtered before the public batch is written.
\n+## Phase 12 commands
\n+All commands are read-only unless the exact owner confirmation is supplied:
\n+```bash
npm run dictionary:release:validate -- --input "path/to/reviewed-batch.json"
npm run dictionary:release:dry-run -- --version v0.1.0 --input "path/to/reviewed-batch.json"
npm run dictionary:release:prepare -- --version v0.1.0 --confirm "PREPARE v0.1.0" --input "path/to/reviewed-batch.json"
npm run dictionary:release:verify
npm run dictionary:release:list
npm run dictionary:release:rollback -- --version v0.0.9 --confirm "ROLLBACK v0.0.9"
```
\n+Validation covers stable IDs/slugs, bilingual pairs, source and bibliography references, meaning-to-source links, review state, approval fingerprints, duplicate identities, relationship references, valid reciprocal related links and invalid component dependency cycles. Preparation never commits, pushes, deploys or publishes. An empty production dictionary is valid but remains explicitly publication-blocked.
\n+## Phase 12 correction overlays
\n+The editor stores correction proposals in ignored local state under `tools/dictionary-editor/.local/`. Bengali, Latin and original spelling, paired meanings, alternative spellings, source references, language and origin metadata can be proposed without overwriting the immutable source record. The effective fingerprint changes and any previous approval becomes stale; a fresh human review is required before release readiness returns.
\n+Synthetic positive and negative release tests live in `tests/unit/release-pipeline.test.ts`. They use isolated temporary directories and never write synthetic or private records to `data/releases/`.
