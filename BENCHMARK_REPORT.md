# Name Era Phase 7 Benchmark Report

These measurements were produced by `npm run benchmark` on isolated in-memory synthetic search-index entries. No synthetic record was written to `data/` or a production artifact. Times are single-run observations on the local machine, not service-level guarantees. `heapDeltaBytes` is a JavaScript heap observation and is not a full resident-memory measurement.

Fuzzy search was measured through 10,000 records. It was deliberately not run above that limit to respect the modest-resource instruction.

| Records | Index generation ms | JSON bytes | Gzip bytes | Heap delta bytes | Exact ms | Reverse meaning ms | Fuzzy ms |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 0.377 | 76,001 | 6,250 | 213,984 | 2.575 | 1.509 | 34.972 |
| 1,000 | 1.135 | 760,001 | 59,105 | 1,929,680 | 16.129 | 14.445 | 75.569 |
| 5,000 | 4.500 | 3,800,001 | 293,848 | 5,663,744 | 64.676 | 60.295 | 316.565 |
| 10,000 | 11.534 | 7,600,001 | 587,197 | 0 | 114.833 | 115.749 | 607.417 |
| 25,000 | 50.362 | 19,000,001 | 1,467,422 | 0 | 274.842 | 272.238 | not run |
| 50,000 | 56.457 | 38,000,001 | 2,934,407 | 36,624,248 | 587.365 | 546.813 | not run |
| 100,000 | 152.504 | 76,000,001 | 5,868,370 | 132,109,264 | 1,110.962 | 1,093.739 | not run |

## Interpretation

- Exact and reverse searches are linear scans, so their measured latency rises roughly with corpus size.
- A monolithic browser index reaches about 5.87 MB gzip / 76 MB JSON in this synthetic shape at 100,000 records, before browser object overhead.
- Fuzzy search is materially more expensive than exact search by 10,000 records and remains the main client-side risk.
- The current 16-record application is well below these pressure points.
- Partitioning, an inverted index, or a worker should be considered only after a real owner dictionary and device-specific measurements exist. None was added speculatively in this phase.
