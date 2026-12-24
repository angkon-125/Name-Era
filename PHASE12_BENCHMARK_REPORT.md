# Name Era — Phase 12 benchmark report

## Scope

These measurements are local engineering evidence only. The dictionary rows are generated synthetic records from the existing benchmark harness; they are not owner research data and are not production records. LCP, CLS and Lighthouse remain unmeasured.

Environment recorded by the project status: Node `v24.22.3`, npm `11.19.1`, Windows workspace, local Name Era repository. Timings are single-run observations and should not be treated as cross-machine benchmarks.

## Release-pipeline command timings

Read-only commands were measured with PowerShell `Measure-Command` against the empty production manifest:

| Command | Observed wall time |
|---|---:|
| `npm run dictionary:release:verify` | 906.4 ms |
| `npm run dictionary:release:dry-run -- --input data/names` | 850.5 ms |

The dry run was blocked by the expected unreviewed/strict-release conditions and did not write a file. No prepare timing is reported because no real release was prepared.

## Generated dictionary/search benchmark

Source: `npm run benchmark` (`scripts/benchmark.ts`). Exact search and fuzzy results are measured on generated records only. Fuzzy matching is intentionally not run above 10,000 records under the existing resource guard.

| Records | Exact warm (ms) | Reverse meaning (ms) | Fuzzy (ms) | Gzip index (bytes) |
|---:|---:|---:|---:|---:|
| 100 | 0.153 | 0.116 | 36.487 | 6,250 |
| 1,000 | 0.628 | 0.576 | 77.239 | 59,105 |
| 5,000 | 3.441 | 2.349 | 299.799 | 293,848 |
| 10,000 | 6.267 | 7.929 | 576.926 | 587,197 |
| 25,000 | 13.067 | 12.358 | not run | 1,467,422 |
| 50,000 | 46.412 | 18.637 | not run | 2,934,407 |
| 100,000 | 35.184 | 43.099 | not run | 5,868,370 |

The existing 500 KB compressed-index target is exceeded in the generated 10,000-record row; that is an expected synthetic scale warning, not a claim about the current 16-record production-blocked corpus. No performance target is marked passed solely from these generated rows.

## Release integrity test timing

The Phase 12 release suite passed 5 tests in approximately 0.22 seconds in the isolated Vitest run. It covers positive and negative release behavior, but the timing is not a capacity benchmark.

## Interpretation

- The empty production manifest verifies quickly and remains publication-blocked.
- Release validation is dominated by JSON/schema and integrity work, not network calls; the pipeline has no live API or backend dependency.
- Generated search scaling is documented for future capacity work. Real editorial records and a documented production device still require separate measurement.
