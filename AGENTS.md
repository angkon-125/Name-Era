# Name Era project instructions

- Workspace boundary: work only in `E:\hobby project\Name-Era`. Do not read from or modify `E:\AGI`, AURELIS, the parent `E:\` repository, or unrelated processes.
- The exact project root is `E:\hobby project\Name-Era`; it has an independent nested Git repository authorized by the owner. Never stage, commit, clean, reconfigure, or otherwise mutate the parent `E:\` repository.
- Keep the local preview on `127.0.0.1:3000`. Leave an unrelated process alone if that port becomes occupied.
- Preserve `error.md`; its current specification governs architecture, data quality, privacy, visual language, acceptance criteria, and release boundaries. The nested-repository exception is the only authorized amendment.
- No external publishing, deployment, analytics, live LLM/API, account, server database, public submissions, tracking scripts, secret keys, or raw full-name transmission.
- Use strict TypeScript, App Router, validated static data, accessible native controls, and local-only preferences/favourites. Production content must contain only human-reviewed records; clearly label any source-checked local preview.
- Quality gate: run `npm run validate:data`, `npm run build:index`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e` when browsers are available, `npm run build`, and verify `npm run start`/the local URL where possible.
- Do not fabricate meanings, sources, review evidence, benchmarks, or successful checks. Record progress, failures, and recovery notes in `STATUS.md` after each phase.
- Phase 7 adds a versioned universal dictionary contract. Preserve legacy records through the adapter; do not rewrite editorial JSON. Owner-supplied external batches are read-only inputs to `npm run dictionary:validate -- --input "<path>"`.
- Keep transliteration mappings explicit, reviewed and source-identified. Never infer a verified identity from approximate transliteration.
- Keep global language/origin values extensible; do not infer language from script or force new origins into a fixed enum.
- `npm run test:e2e` uses isolated port 3001 by default so the preserved local preview on port 3000 is not restarted or interfered with.
- Phase 7 documentation and machine-readable schema files are part of the project contract: `PHASE7_REPORT.md`, `DICTIONARY_SCHEMA.md`, `DICTIONARY_IMPORT_GUIDE.md`, `SEARCH_ARCHITECTURE.md`, `BENCHMARK_REPORT.md`, and `schemas/dictionary.schema.json`.
- Phase 8 adds `PHASE8_REPORT.md`, `PHASE8_BENCHMARK_REPORT.md` and `PHASE8_AUDIT_SUMMARY.json`. Keep the production publication guard in `src/lib/data/publication.ts`; source-checked records belong only in the explicit preview path.
- The Phase 8 owner package, when present, is a read-only input. Validate it together with the application corpus using repeated `--input` arguments; never copy it into `data/`, inspect or import a hold directory, or change its records.
- Preserve the search lookup and Fuse caches unless a measured regression justifies a change. Keep Arabic normalization Unicode-aware and retain explicit bilingual labels for missing language/script metadata.
