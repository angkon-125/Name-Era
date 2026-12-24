# Name Era — Phase 8 Benchmark Report

Date: 2026-12-23  
Command: `npm run benchmark`

These measurements use generated-only records. They are engineering measurements, not claims about an owner-supplied dictionary, user traffic or a production device. Fuzzy work is intentionally not run above 10,000 records by the resource guard.

| Records | Index generation ms | Lookup build ms | Exact cold ms | Exact warm ms | Reverse meaning ms | Fuzzy ms | Gzip bytes |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 0.365 | 3.023 | 0.599 | 0.163 | 0.933 | 34.785 | 6,250 |
| 1,000 | 1.903 | 30.425 | 0.730 | 0.766 | 0.656 | 118.712 | 59,105 |
| 5,000 | 7.496 | 123.274 | 4.609 | 3.309 | 2.231 | 285.297 | 293,848 |
| 10,000 | 9.016 | 255.908 | 10.347 | 6.513 | 7.411 | 564.248 | 587,197 |
| 25,000 | 25.465 | 569.724 | 12.466 | 10.711 | 11.836 | not run | 1,467,422 |
| 50,000 | 67.340 | 1,178.912 | 48.740 | 26.065 | 15.205 | not run | 2,934,407 |
| 100,000 | 163.430 | 2,289.515 | 37.729 | 36.600 | 47.588 | not run | 5,868,370 |

Every exact and reverse-meaning probe returned one result. Fuzzy probes returned five results at measured sizes. `lookupBuildMs` is the one-time normalized lookup construction cost; warm timings demonstrate reuse for the same index instance. Heap deltas are emitted by the benchmark for diagnostics but are not treated as stable capacity guarantees.

## Interpretation

- The lookup cache removes repeated normalization and gives exact/reverse lookup a deterministic map path after one-time preparation.
- Prefix search remains a deliberate linear scan, which keeps ordering and candidate behavior simple for the current small corpus.
- Fuse construction is cached per index, while the 10,000-record fuzzy guard prevents uncontrolled resource use.
- The 56-record external corpus could not be measured because `E:\hobby project\Name-Era-Phase8` was unavailable.
