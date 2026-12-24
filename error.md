# Name Era | Codex build brief

**Project root** `E:\hobby project\Name-Era`  
**Brand** Name Era · নেম এরা  
**Tagline** Every name has a story. · প্রতিটি নামের পেছনে আছে একটি গল্প।

This is the project specification. Keep this file intact. Put diagnostics and progress in `STATUS.md`. Read the entire brief before starting. When asked to execute it, implement phases 0–5 in order in one continuous run. A preflight report alone is incomplete. Leave publication and the future roadmap for separate instructions.

## 0. Establish the workspace

1. Before writing, compare the resolved working directory with the exact Windows project root above, allowing case differences and trailing separators. Quote paths containing spaces. If the location is wrong, redirected outside the project, or inside an unrelated parent Git repository, stop and report the actual location and the correct folder to open, unless the owner has explicitly authorized a dedicated nested Git repository at this exact project root. When that exception is authorized, initialize the nested repository only here and verify that `git rev-parse --show-toplevel` resolves to this project root. Never scan the drive looking for it.
2. Leave `E:\AGI`, AURELIS, its services, port 8080 and its data alone. Do not read from, import from or modify them. Avoid global installs, machine configuration changes and terminating unrelated processes. Keep development dependencies project-local. Use the existing Node and npm tools. No shared project environments.
3. Inspect existing project files, applicable instructions, Git status, Node, npm and port 3000 availability. Preserve uncommitted work and existing configuration. Never reset, clean or force-overwrite. If no Git repository exists, initialize one here only. Do not commit, push, connect a remote or publish without the owner's instruction.
4. Create a short root `AGENTS.md` if absent. Include the workspace boundary, ports, privacy rules, quality checks and a pointer to this brief. Preserve existing instructions and reconcile compatible ones. Record progress in `STATUS.md` after each phase. On resume, verify existing work and continue from the first unfinished item. Never scaffold over a working app.
5. Use loopback `127.0.0.1:3000` for local previews. If occupied by an unrelated process, leave it alone, report the conflict and continue independent implementation, build and offline checks. Keep resource use modest while the other project runs.

## 1. Build the foundation

Build a mobile-first name dictionary for Bangladesh. A visitor can type a name in Bangla, Latin letters, Arabic or mixed scripts and immediately see the best supported meaning, its origin and the evidence. Default to Bangla, with an English switch that preserves the current entry. The initial operating cost target is ৳0 per month within Vercel Hobby limits.

Use compatible stable releases of Next.js App Router, React, strict TypeScript, Tailwind CSS and npm. Check installed Node compatibility first. Retain one lockfile. Use Zod for data validation, Fuse.js for approximate matches, Vitest for unit tests and Playwright for browser checks. Prefer native controls. Add Lucide icons or individual shadcn/ui components only where useful.

The folder already contains this brief. Create files directly if a scaffolder rejects a nonempty directory. Never delete the brief, create a second nested application root or install a global CLI to work around this.

### Data flow

- At build time, validate source records, select reviewed entries, build alias and meaning indexes and pre-render individual pages using `generateStaticParams`. Use the same validated records to generate canonical metadata and the sitemap. Fail validation before publishing broken entries.
- At runtime, load a compact static index on the first search interaction. Keep a short result summary in the index for full-name analysis. Load the full entry through its canonical page. Run matching, favourites and card rendering on the device. No live LLM, paid API, account, server database or continuously running backend.
- On Vercel use the standard Next.js build with static public content. Avoid request-time rendering for name pages. Defer large dictionaries, audio and heavy card code until needed. If the compressed index exceeds 500 KB, measure first and then split by script and prefix. Preserve cross-script alias lookup.

### File responsibilities

| Location | Responsibility |
|---|---|
| `src/app/` | Pages, layout, routes, metadata, sitemap and accessible missing-page state |
| `src/components/` | Search box, result list, name details, cards, controls and navigation |
| `src/lib/search/` | Normalization, aliases, compound segmentation, ranking and reverse search |
| `src/lib/data/` | Schema, public record selection and index generation |
| `src/lib/i18n/` | Bangla and English interface strings |
| `src/lib/storage/` | Optional favourites and language preference |
| `data/names/` | Curated UTF-8 records grouped by origin |
| `data/sources/` | Bibliography, attribution and reuse terms |
| `data/drafts/` | Research candidates excluded from public builds |
| `scripts/` | Validation, duplicate checks, index generation and size reporting |
| `public/` | Licensed assets and generated public indexes only |
| `tests/` | Unit fixtures and end-to-end journeys |
| `README.md` | Run, test, add a name, review data, deploy and roll back |

## 2. Create a trustworthy dictionary

Prioritize Arabic, Bengali, Sanskrit and Persian origins used in Bangladesh. Expand to Urdu, Turkish and other origins when evidence is available. Keep script, linguistic origin, cultural usage and grammatical meaning separate.

### Record contract

Each record has a permanent unique ID, stable lowercase URL slug, display forms, one or more glosses in both languages, original script when known, origin, documented aliases, optional pronunciation, usage, meaning tags, related IDs, evidence and review state. Allow multiple records for one spelling. Model compound names explicitly. Never require a fabricated Arabic spelling or a gender label.

Example draft for research. Verify the links and each claim before promotion. The example must stay out of the public index until reviewed.

```json
{
  "id": "noor-ar-001",
  "slug": "noor",
  "forms": {"bn": "নূর", "en": "Noor", "ar": "نُور"},
  "origin": ["Arabic"],
  "meaning": {"bn": ["আলো"], "en": ["light"]},
  "aliases": {"bn": ["নুর"], "en": ["Nur", "Nour"], "ar": ["نور"]},
  "kind": "single",
  "tags": ["light", "আলো"],
  "relatedIds": [],
  "sources": [
    {"claim": "Arabic word", "url": "https://en.wiktionary.org/wiki/نور"},
    {"claim": "Bengali meaning", "url": "https://en.wiktionary.org/wiki/নূর"},
    {"claim": "Given name", "url": "https://en.wiktionary.org/wiki/Noor"}
  ],
  "reviewStatus": "draft"
}
```

- Aim for 100 reviewed names in the prototype. Start with a small, varied set covering all scripts, a compound and ambiguous aliases. Research using accessible dictionaries and onomastic references. Write original explanations. Observe source licences and attribution. A dictionary definition alone does not establish usage as a given name.
- Use draft, source-checked and human-reviewed states. Record actual reviewer, review date, source locator and supported claims for human-reviewed entries. Never invent review, citations, popularity, religious status, personality, lucky numbers or combined meanings. Keep disputed interpretations separate. Require precise citations for Quranic claims and distinguish a word occurrence from a personal name.
- Production includes only human-reviewed records. For local development, allow clearly marked, source-checked previews with a visible Bangla/English review-pending banner. If research is unavailable, use isolated test fixtures and a clearly labelled local demo. Keep all unreviewed data out of public routes, indexes, cards, metadata and sitemap. Never silently ship an empty dictionary. Flag publication as blocked if no reviewed entries exist. Continue coding and testing even when the content target is pending.
- Reject duplicate IDs or slugs, missing bilingual glosses, invalid source references, unsupported review states and broken related IDs. Report alias collisions as candidate lists. Never overwrite one name with another. Include a documented editorial checklist and an example of adding a record.

## 3. Implement search and the interface

### Search rules in priority order

1. Preserve original display text. Normalize search keys with Unicode NFC, trimmed and collapsed whitespace, Latin case folding and conservative punctuation variants. Support a secondary Arabic key without optional vowel marks or tatweel. Preserve meaningful Bangla vowel signs and distinct letters. Never remove all Unicode combining marks.
2. Look up exact forms, then reviewed aliases, then normalized keys. Each key maps to an array of IDs. Show choices with script and origin when ambiguous. Treat Md., Md and মোঃ as possible abbreviations in context. Never silently expand them.
3. For full names, match the whole phrase first, then longest known compounds before single words. Preserve order and unknown components. For example, keep Abdul Rahman together when documented. Display individual meanings without inventing a sentence. Only show a combined meaning if sourced for that complete name.
4. Rank prefix matches before approximate ones. Lazy-load fuzzy matching. Tune it with fixtures, suppress weak short-query matches and label suggestions clearly. Never present a typo suggestion as verified identification. Use deterministic tie breaks. Search meanings separately via bilingual glosses and tags.
5. For unknown input, show “আমরা এখনও এই নামের নির্ভরযোগ্য অর্থ খুঁজে পাইনি।” or “We haven’t found a reliable meaning for this name yet.” Offer spelling suggestions, clearing and browsing. Avoid fake request submissions.

### Screens

| Route | Required first-run behavior |
|---|---|
| `/` | Prominent “আপনার নামের অর্থ কী?” search, real example chips, language switch, a daily entry and browse link |
| `/name/[slug]` | Name, original script, Bangla and English meanings, origin, variants, documented pronunciation, references, related entries, save and share |
| `/explore` | Browse by letter, origin, documented usage and meaning, with clear filters and empty states |
| `/analyze` | Private full-name input and ordered component results with ambiguous and unknown parts visible |
| `/favorites` | Save entry IDs locally, remove individual items and clear all |
| `/card` | Local name-card editor with preview, theme, size, download and supported native sharing |
| `/sources`, `/about`, `/privacy` | Explain methodology, coverage, corrections, limitations and local data handling |

Use one canonical page per record. Aliases resolve there. Give public pages descriptive titles, unique descriptions, share metadata and internal links. Use a configured production base URL for canonical links. Avoid indexing private tools or demo content. Do not create unverified pages for every spelling.

### Visual direction

Use the exact wordmark **Name Era**, with a visible space, emerald Name and italic gold Era. Set an editorial tone with warm ivory #FAF8F3, deep emerald #0B3D35, charcoal #202824, sage #DCE9E2 and decorative gold #C6A15B. Use dark text on light backgrounds for contrast. Offer a midnight-green dark mode. Keep the search box prominent and the result meaning above secondary details. Use restrained Jamdani-inspired accents. Avoid clutter and unnecessary motion.

Prefer locally hosted licensed typefaces with script-aware fallbacks. Consider Noto Serif Bengali, Hind Siliguri, Amiri, Cormorant Garamond and Inter. Load only needed weights. Support Arabic right-to-left spans, mixed-direction isolation, keyboard navigation, clear focus, screen-reader result announcements, reduced motion and narrow screens. Wait for Bengali input composition to finish before triggering selection.

## 4. Add sharing and privacy

- Generate PNG cards in the browser using Canvas or SVG. Start with Emerald and Ivory themes. Support 1080 × 1080 and 1080 × 1920. Wait for fonts, wrap long text and verify Bangla conjuncts and Arabic joining. Include only chosen text, supported meaning and small branding. Native sharing must follow a user action. Offer download or copy-link fallback.
- Share canonical dictionary links only. Keep typed full names in memory. Do not put raw searches in URLs, analytics, logs, network requests or browser history. Store only opt-in favourites and display preferences. Gracefully handle disabled storage and explain what clearing data does. A canonical page visit can still be visible to the host.
- No tracking scripts, public submissions, microphone permissions or secret keys in the first build. Render inputs as text. Never expose drafts from a public asset directory.

## 5. Verify and hand off

Create npm scripts for `dev`, `validate:data`, `build:index`, `lint`, `typecheck`, `test`, `test:e2e`, `build` and `start`. Build must run data validation and index generation automatically. Make the dev server handle paths with spaces. Run the checks yourself and repair failures. Use test-only records to exercise behavior when the reviewed dataset is small.

| Test | Pass condition |
|---|---|
| Noor, NUR, নূর, নুর, نور, نُور | Same intended fixture via documented variants |
| One alias shared by two origins | Both candidates visible, no silent winner |
| Abdul Rahman plus an unknown component | Compound intact and unmatched portion retained |
| Bangla input composition, mixed script, typo, empty and nonsense input | No premature selection, invented match or crash |
| আলো and light | Relevant bilingual meaning results |
| Keyboard, 360 px mobile and desktop | No clipping, accessible controls, usable language switch |
| Save, reload, remove and disabled storage | Predictable behavior without data loss or crash |
| Both PNG sizes | Correct dimensions, readable scripts and no clipped letters |
| Privacy | No raw full-name transmission or persistence during analysis |
| Production output | No drafts, fixtures or unreviewed previews in public artifacts |
| Clean build | Validation, lint, types, tests and production build succeed |

Measure warm exact and fuzzy search time on a documented device and dataset. Targets are under 10 ms exact, under 100 ms fuzzy, compressed index under 500 KB, LCP under 2.5 seconds, CLS under 0.1 and Lighthouse performance, accessibility and SEO at least 95. Report unmeasured targets as unmeasured. Do not claim browser tests passed when browsers were unavailable.

If available, leave one working local preview at http://127.0.0.1:3000 and verify it responds. Keep it separate from production data checks. Document any unavailable preview, missing tools or pending editorial work. Report files changed, commands and outcomes, actual reviewed and pending counts, preview URL, remaining issues and next action. Keep the report understandable without terminal access.

## Release procedure after separate approval

Use a dedicated personal GitHub repository named `name-era`. Confirm the owner, repository, Vercel project and publication scope before external writes. Import only this app into Vercel, choose the Next.js preset, use the repository root and standard build, set the real canonical URL and keep demo mode off. Check current Hobby eligibility and quotas. No paid resources or custom domain purchases.

Review a preview deployment on mobile, test deep links and refreshes, verify public data and attribution, then promote the approved release. Record the actual URL and last good deployment. If a regression appears, restore the previous working deployment and fix the source before redeploying. Never claim a URL has been reserved or published without evidence.

## Future roadmap

After the prototype, grow to 500–2,000 reviewed entries for beta and 5,000 for version 1. Expand by observed demand and editorial capacity. Add origin, meaning and alphabet landing pages, separate Bangla and English URLs with language alternates, additional card themes, random discovery, documented pronunciation audio, baby-name collections and an explicit moderated correction or request flow. Consider offline support and PostgreSQL only when measured needs justify the additional maintenance. Keep these out of the first run.
