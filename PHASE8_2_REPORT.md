# Name Era — Phase 8.2 Report

## Scope

Phase 8.2 integrates the owner-provided celestial zodiac artwork as a static decorative background for the existing homepage hero only. Navigation, typography, controls, layout dimensions, search behavior, routes, dictionary data, publication logic and dark-mode controls were preserved.

## Source and assets

The requested `E:\DOWNLOADS\Name-Era-Zodiac.png` was not present. The only clearly matching zodiac artwork in `E:\DOWNLOADS` was `Luminous ivory zodiac atlas.png`; its visible composition matches the brief and it was used unchanged as the source.

| Asset | Dimensions | Format | Bytes | Reduction from source |
|---|---:|---|---:|---:|
| `E:\DOWNLOADS\Luminous ivory zodiac atlas.png` | 1923 × 818 | PNG | 3,019,250 | — |
| `public/images/backgrounds/name-era-celestial.webp` | 1920 × 817 | WebP | 262,650 | 91.30% |
| `public/images/backgrounds/name-era-celestial-mobile.webp` | 900 × 736 | WebP | 98,302 | 96.74% |

The desktop asset is below 400 KB and the mobile asset is below 180 KB. No dependency was installed; the existing `sharp` dependency supplied the conversion.

## Implementation

- `src/app/page.tsx` now uses an isolated, absolute `.hero-celestial-background` layer in place of the hero-only diagonal stripe usage. The foreground grid receives only a stacking-context class; its geometry is unchanged.
- `src/app/globals.css` defines non-repeating, edge-to-edge desktop/mobile artwork, light-mode ivory readability gradients and dark-mode deep-emerald overlays. The layer has `pointer-events: none` and is excluded from accessibility with `aria-hidden`.
- Desktop uses the full composition with the zodiac wheel right-aligned. Viewports below 768px use the optimized mobile crop.
- No JavaScript, animation loop, external request, new route, data record or dictionary file was added or changed.

## Visual evidence

Baseline and final screenshots were captured with the installed Chrome executable at the same viewports:

- `artifacts/phase8.2/baseline/desktop-light.png`
- `artifacts/phase8.2/baseline/desktop-dark.png`
- `artifacts/phase8.2/baseline/mobile-light.png`
- `artifacts/phase8.2/baseline/mobile-dark.png`
- `artifacts/phase8.2/after/desktop-light.png`
- `artifacts/phase8.2/after/desktop-dark.png`
- `artifacts/phase8.2/after/mobile-light.png`
- `artifacts/phase8.2/after/mobile-dark.png`

The measured heading, search panel and primary CTA boxes are identical before and after at 1366 × 768 and 390 × 844; the measurements are recorded in `artifacts/phase8.2/baseline/geometry.json` and `artifacts/phase8.2/after/geometry.json`.

The background layer was checked at 320 × 568, 360 × 800, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1366 × 768, 1440 × 900, 1920 × 1080 and 2560 × 1440 in light and dark modes. At every size the hero width matched the viewport and the layer was absolute, inset to zero and non-interactive. A 4px document overflow at 320px is pre-existing: removing only the new background/isolation classes reproduces the same 324px scroll width.

## Regression and quality gates

- `npm run validate:data` — passed: 16 records, 16 source-checked, 0 human-reviewed; the existing two alias collisions and four relationship-cycle warnings remain reported; publication remains blocked as specified.
- `npm run build:index` — passed: 0 reviewed production records. The source-checked preview was restored with `npm run build:index:preview` for the final local handoff.
- `npm run lint` — passed with zero warnings.
- `npm run typecheck` — passed.
- `npm run test` — passed: 6 files, 23 tests.
- `npm run test:e2e` — passed: 8 Chromium tests across desktop/mobile on isolated port 3001.
- Targeted Chrome journeys — passed: homepage, Noor search result, unknown-name state, language switch, dark mode, favorites, full-name analysis and card generator. Details are in `artifacts/phase8.2/regression-journeys.json`.
- `npm run build` — passed: Next.js 15.5.31 production build with 13 static routes.
- `npm run start` smoke — passed on port 3000: `/` 200 and `/search-index.json` 200 with the empty reviewed index; `/search-index.preview.json` and `/name/noor` were absent as expected in production.
- Final dev preview smoke — passed: `http://127.0.0.1:3000/` 200 and `/search-index.preview.json` 200 with 16 source-checked entries.

## Dictionary integrity

The four dictionary files remain byte-identical to the existing Phase 8 hashes. No records, review statuses or editorial JSON were changed.

| File | SHA-256 |
|---|---|
| `data/names/arabic.json` | `16832FE75CBAC225CF8F82A648971FEC0DA9BFEAFC01EE1B09198F2A6CF85897` |
| `data/names/bengali.json` | `DD85A2EFACC9D28EF08E2E99BC1BA8298A4BFC4586C68B455FD9E3DAE97CEFE3` |
| `data/names/persian.json` | `2A7445F0B912B84045AE3B23C330CF0740B687854DF2FBBE951CD23AA6819D39` |
| `data/names/sanskrit.json` | `1593BE883DDCA12E527E51A8F9686945778601D1E49431DC5268B58733C48F3B` |

No deployment, publication, commit or push was performed. The working local preview remains at `http://127.0.0.1:3000/`.
