# Dictionary Import and Validation Guide

The import engine is read-only. It validates owner-supplied JSON; it does not copy, merge, approve, rewrite, or publish records.

## Command

```bash
npm run dictionary:validate -- --input "E:\path\to\batch.json"
npm run dictionary:validate -- --input "E:\path\to\batch-directory"
```

`--input` may be repeated. A directory is scanned recursively for `.json` files. With no `--input`, the compatibility command validates `data/names/`.

## Accepted batch shapes

An input file may be a JSON array of records, or an envelope:

```json
{
  "schemaVersion": 2,
  "batchId": "owner-batch-id",
  "records": []
}
```

`entries` may be used instead of `records` for an index-shaped batch. Version 1 legacy records are detected from their existing fields. Version 2 records must satisfy the universal schema and use paired Bengali/English senses.

## Reported checks

The command reports schema versions, review counts, duplicate IDs/slugs, alias collisions, missing paired translations, missing sources, broken relationships, cycles in related records, and batch compatibility issues. A non-zero exit code means a blocking validation error was found.

## Safe workflow

1. Keep the owner source batch outside the application data directory.
2. Run the command with an explicit `--input` path.
3. Review every error, warning, collision, and cycle with the owner/editor.
4. Do not treat source-checked data as approved.
5. Only an owner-authorized engineering/editorial workflow should copy a reviewed batch into application data.
6. Run the complete quality gate before any future publication decision.

Synthetic multilingual fixtures exist only inside automated tests. They are not dictionary records and are not included in production indexes.
