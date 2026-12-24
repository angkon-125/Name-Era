import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildOverview,
  buildReleaseCandidate,
  buildReleaseManagement,
  applyCorrectionOverlay,
  fingerprintRecord,
  listRecords,
  loadCorrections,
  loadDecisions,
  loadEditorCorpus,
  parseCorrectionPatch,
  releaseSummary,
  serializeRecord,
  type DecisionKind,
  type EditorialDecision,
} from "./editor-data";
import { listReleaseHistory, prepareProductionRelease, readReleaseVersionRecords } from "./release-pipeline";

const toolRoot = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(toolRoot, "..", "..");
const host = "127.0.0.1";
const defaultPort = 3100;
const decisionFile = process.env.NAME_ERA_EDITORIAL_STATE_FILE ?? join(toolRoot, ".local", "editorial-decisions.json");
const correctionFile = process.env.NAME_ERA_CORRECTION_STATE_FILE ?? join(toolRoot, ".local", "correction-overlays.json");
const productionRoot = process.env.NAME_ERA_PRODUCTION_RELEASE_ROOT ?? join(projectRoot, "data", "releases");

/*
const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex,nofollow,noarchive" />
    <title>Name Era · Local Editorial Dashboard</title>
    <link rel="stylesheet" href="/styles.css" />
  </head>
  <body>
    <div class="shell">
      <header class="topbar">
        <a class="wordmark" href="/" aria-label="Name Era local editorial dashboard"><span>Name</span> <em>Era</em></a>
        <div class="topbar-actions">
          <span class="local-chip">LOCAL ONLY</span>
          <button class="icon-button" id="theme-toggle" type="button" aria-label="Switch color theme">◐</button>
        </div>
      </header>
      <main>
        <section class="hero-card">
          <div>
            <p class="eyebrow">Dictionary management · Phase 11</p>
            <h1>Editorial dashboard</h1>
            <p class="hero-copy">Inspect immutable research records, record one human decision at a time, and prepare a separate release candidate when the owner is ready.</p>
          </div>
          <div class="guard-panel" role="status">
            <span class="guard-icon">✦</span>
            <div><strong>Research stays separate</strong><span>Nothing here writes to <code>data/names</code>, the public app, or deployment output.</span></div>
          </div>
        </section>

        <div id="notice" class="notice" role="status" hidden></div>
        <section id="inventory" class="metric-grid" aria-label="Dictionary inventory"></section>

        <section class="dashboard-grid">
          <article class="panel distribution-panel">
            <div class="panel-heading"><div><p class="eyebrow">Coverage</p><h2>Language &amp; origin</h2></div><span id="source-summary" class="muted"></span></div>
            <div class="distribution-columns"><div><h3>Language identifiers</h3><div id="language-distribution" class="bars"></div></div><div><h3>Origins</h3><div id="origin-distribution" class="bars"></div></div></div>
          </article>
          <article class="panel health-panel">
            <div class="panel-heading"><div><p class="eyebrow">Quality gate</p><h2>Warnings &amp; collisions</h2></div><span id="validation-badge" class="status-badge"></span></div>
            <div id="health-summary" class="health-summary"></div>
            <details><summary>Missing-field warnings</summary><div id="missing-fields" class="issue-list"></div></details>
            <details><summary>Alias collision candidates</summary><div id="collisions" class="issue-list"></div></details>
          </article>
        </section>

        <section class="panel records-panel" aria-labelledby="records-heading">
          <div class="panel-heading records-heading"><div><p class="eyebrow">Immutable corpus</p><h2 id="records-heading">Dictionary records</h2></div><span id="result-count" class="muted"></span></div>
          <div class="filters">
            <label class="search-field"><span>Search records</span><input id="search" type="search" placeholder="Search Bengali, English, ID or source…" autocomplete="off" /></label>
            <label><span>Review state</span><select id="status-filter"><option value="all">All states</option><option value="draft">Draft</option><option value="source-checked">Source checked</option><option value="human-reviewed">Human reviewed</option></select></label>
            <label><span>Origin</span><select id="origin-filter"><option value="all">All origins</option></select></label>
            <label><span>Language</span><select id="language-filter"><option value="all">All languages</option></select></label>
          </div>
          <div class="table-wrap"><table><thead><tr><th scope="col">Name</th><th scope="col">Meaning</th><th scope="col">Origin</th><th scope="col">State</th><th scope="col"><span class="sr-only">Inspect</span></th></tr></thead><tbody id="record-rows"></tbody></table></div>
          <div class="pagination"><button id="previous-page" class="secondary-button" type="button">Previous</button><span id="page-label" class="muted"></span><button id="next-page" class="secondary-button" type="button">Next</button></div>
        </section>

        <section class="release-grid">
          <article class="panel release-panel"><div class="panel-heading"><div><p class="eyebrow">Safe handoff</p><h2>Release candidate</h2></div><span class="status-badge pending">Local only</span></div><p>Approved records are copied into a separate candidate file with review metadata. Draft and source-checked records never enter the export.</p><div id="release-summary" class="release-summary"></div><button id="export-button" class="gold-button" type="button">Export approved candidate</button><a class="text-link" href="/RELEASE_WORKFLOW.md" target="_blank" rel="noreferrer">Read release workflow</a></article>
          <article class="panel privacy-panel"><div class="panel-heading"><div><p class="eyebrow">Boundary</p><h2>Production protection</h2></div><span class="guard-icon">✓</span></div><ul><li>Loopback server only: <code>127.0.0.1:3100</code></li><li>Owner-supplied JSON is read-only</li><li>No analytics, accounts, LLMs or cloud database</li><li>Editorial notes stay in ignored local state</li><li>Publication guard remains in <code>src/lib/data/publication.ts</code></li></ul></article>
        </section>
      </main>
      <footer><span>Name Era · local editorial tooling</span><span>Every approval is explicit, attributable and reversible.</span></footer>
    </div>

    <dialog id="record-dialog" aria-labelledby="record-dialog-title"><div class="dialog-inner"><div class="dialog-heading"><div><p class="eyebrow">Record inspection</p><h2 id="record-dialog-title">Record</h2></div><button id="close-dialog" class="icon-button" type="button" aria-label="Close record">×</button></div><div id="record-details"></div><section class="review-section"><div><p class="eyebrow">Owner action required</p><h3>Editorial decision</h3><p class="muted">Codex cannot approve content. Complete this form only after the human owner has checked every supported claim and source locator.</p></div><form id="review-form"><input id="review-record-id" type="hidden" /><label>Reviewer identity<input id="reviewer" name="reviewer" required placeholder="Actual reviewer name or team" /></label><div class="form-row"><label>Review date<input id="reviewed-on" name="reviewedOn" type="date" required /></label><label>Source locator<input id="source-locator" name="sourceLocator" required placeholder="Page, section or stable locator" /></label></div><label>Supported claims<textarea id="supported-claims" name="supportedClaims" required rows="3" placeholder="One claim per line; only claims checked by the owner"></textarea></label><label>Private review notes<textarea id="review-notes" name="notes" rows="3" placeholder="Correction context or decision notes; stored locally"></textarea></label><label id="approval-confirmation-label" class="confirmation-label">To approve, type <code id="approval-code"></code><input id="approval-confirmation" name="confirmation" autocomplete="off" placeholder="Required for approval" /></label><div class="review-actions"><button id="correction-button" class="secondary-button" type="button">Queue correction</button><button id="approve-button" class="gold-button" type="submit">Approve one record</button></div></form></section></div></dialog>
    <script src="/client.js" defer></script>
  </body>
</html>`;

const stylesCss = `:root{color-scheme:light;--ivory:#faf8f3;--panel:#fffdf8;--ink:#202824;--muted:#5b6b65;--emerald:#0b3d35;--emerald-2:#126456;--sage:#dce9e2;--gold:#c6a15b;--line:#d9e2dc;--shadow:0 18px 50px rgba(11,61,53,.10);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}html[data-theme=dark]{color-scheme:dark;--ivory:#10231f;--panel:#16302a;--ink:#f4f5ef;--muted:#b2c2bc;--emerald:#081b18;--emerald-2:#7fc7ad;--sage:#25463c;--gold:#e0bb72;--line:#315248;--shadow:0 18px 50px rgba(0,0,0,.22)}*{box-sizing:border-box}body{margin:0;background:var(--ivory);color:var(--ink);line-height:1.5}button,input,select,textarea{font:inherit}button{cursor:pointer}code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.87em;color:var(--emerald-2)}.shell{max-width:1440px;margin:0 auto;padding:0 28px 28px}.topbar{height:74px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line)}.wordmark{color:var(--emerald-2);font-family:Georgia,serif;font-size:1.35rem;font-weight:700;text-decoration:none;letter-spacing:-.03em}.wordmark em{color:var(--gold);font-style:italic}.topbar-actions{display:flex;align-items:center;gap:12px}.local-chip,.status-badge{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:99px;padding:4px 10px;color:var(--muted);font-size:.72rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.status-badge.ok{color:#18704c;border-color:#9dd7b8;background:#ecfaf1}.status-badge.warn,.status-badge.pending{color:#996f2b;border-color:#e0c886;background:#fff8e7}.icon-button{border:1px solid var(--line);background:var(--panel);color:var(--ink);width:38px;height:38px;border-radius:50%;font-size:1.15rem}.hero-card{margin:30px 0 20px;padding:38px;display:grid;grid-template-columns:1.45fr .85fr;gap:28px;border:1px solid var(--line);border-radius:24px;background:linear-gradient(125deg,var(--emerald),#145b4d);color:#f8f6ef;box-shadow:var(--shadow)}.hero-card .eyebrow{color:#d3e3da}.hero-card h1{font-family:Georgia,serif;font-size:clamp(2.25rem,5vw,4.3rem);letter-spacing:-.055em;line-height:1.05;margin:8px 0 12px}.hero-copy{max-width:650px;color:#dbece4;font-size:1.05rem}.eyebrow{color:var(--emerald-2);font-size:.71rem;font-weight:800;letter-spacing:.13em;margin:0;text-transform:uppercase}.guard-panel{align-self:end;display:flex;gap:12px;padding:17px;border:1px solid rgba(255,255,255,.22);border-radius:16px;background:rgba(0,0,0,.12)}.guard-panel strong,.guard-panel span{display:block}.guard-panel span:not(.guard-icon){color:#dbece4;font-size:.9rem}.guard-icon{color:var(--gold);font-size:1.2rem}.notice{margin:14px 0;padding:12px 16px;border-radius:12px;background:#fff2d8;border:1px solid #e9cd91;color:#76551d}.notice[hidden]{display:none}.metric-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin:18px 0}.metric-card,.panel{border:1px solid var(--line);border-radius:18px;background:var(--panel);box-shadow:var(--shadow)}.metric-card{padding:18px 19px}.metric-label{color:var(--muted);font-size:.84rem}.metric-value{display:block;margin-top:6px;font-family:Georgia,serif;font-size:2.15rem;letter-spacing:-.04em;color:var(--emerald-2)}.dashboard-grid,.release-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:18px;margin:18px 0}.panel{padding:24px}.panel-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;margin-bottom:18px}.panel-heading h2{margin:4px 0 0;font-family:Georgia,serif;font-size:1.55rem;letter-spacing:-.03em}.muted{color:var(--muted);font-size:.86rem}.distribution-columns{display:grid;grid-template-columns:1fr 1fr;gap:24px}.distribution-columns h3{margin:0 0 12px;font-size:.88rem;color:var(--muted)}.bar-row{display:grid;grid-template-columns:minmax(80px,.8fr) 1.3fr 35px;align-items:center;gap:10px;margin:10px 0;font-size:.84rem}.bar-track{height:8px;border-radius:99px;background:var(--sage);overflow:hidden}.bar-fill{height:100%;border-radius:99px;background:var(--gold)}.bar-count{text-align:right;color:var(--muted)}.health-summary{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.health-pill{padding:9px 11px;border-radius:12px;background:var(--sage);font-size:.82rem}.health-pill strong{display:block;font-size:1.2rem;color:var(--emerald-2)}details{border-top:1px solid var(--line);padding:12px 0}summary{cursor:pointer;font-weight:700;font-size:.9rem}.issue-list{max-height:170px;overflow:auto;margin-top:9px}.issue-item{padding:7px 0;border-bottom:1px dashed var(--line);font-size:.8rem}.issue-item:last-child{border-bottom:0}.records-panel{margin-top:18px}.records-heading{margin-bottom:20px}.filters{display:grid;grid-template-columns:2fr repeat(3,1fr);gap:12px;margin-bottom:18px}.filters label,.review-section label{display:grid;gap:6px;color:var(--muted);font-size:.79rem;font-weight:700}.filters input,.filters select,.review-section input,.review-section textarea{width:100%;border:1px solid var(--line);border-radius:10px;background:var(--ivory);color:var(--ink);padding:10px 11px}.filters input:focus,.filters select:focus,.review-section input:focus,.review-section textarea:focus{outline:3px solid rgba(198,161,91,.35);border-color:var(--gold)}.table-wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;min-width:720px}th{text-align:left;color:var(--muted);font-size:.72rem;letter-spacing:.08em;text-transform:uppercase}th,td{padding:13px 10px;border-bottom:1px solid var(--line);vertical-align:top}td{font-size:.87rem}.record-name{font-weight:800}.record-script{color:var(--muted);font-size:.78rem;margin-top:2px}.meaning-pair{display:grid;gap:1px}.meaning-pair .bn{font-size:.98rem}.meaning-pair .en{color:var(--muted);font-size:.79rem}.state-pill{display:inline-flex;padding:4px 8px;border-radius:99px;font-size:.72rem;font-weight:800;white-space:nowrap}.state-pill.draft{background:#f3e9e2;color:#8b4e39}.state-pill.source-checked{background:#e7f0fa;color:#2f5e8e}.state-pill.human-reviewed{background:#e8f7ed;color:#19724b}.inspect-button,.text-link{color:var(--emerald-2);font-weight:800;border:0;background:transparent;text-decoration:underline;text-underline-offset:3px}.pagination{display:flex;align-items:center;justify-content:center;gap:18px;margin-top:18px}.secondary-button,.gold-button{border-radius:10px;padding:10px 15px;font-weight:800}.secondary-button{border:1px solid var(--line);background:var(--ivory);color:var(--ink)}.gold-button{border:1px solid #b18c47;background:var(--gold);color:#302411}.secondary-button:disabled,.gold-button:disabled{cursor:not-allowed;opacity:.5}.release-grid{grid-template-columns:1.1fr .9fr}.release-panel p,.privacy-panel li{color:var(--muted);font-size:.9rem}.release-summary{padding:13px;border-radius:12px;background:var(--sage);margin:15px 0}.release-summary strong{font-size:1.35rem;color:var(--emerald-2)}.release-summary code{display:block;word-break:break-all;margin-top:4px}.release-panel .text-link{display:inline-block;margin-left:14px}.privacy-panel ul{padding-left:20px;margin:0}.privacy-panel li{margin:8px 0}footer{display:flex;justify-content:space-between;color:var(--muted);font-size:.78rem;padding:26px 2px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}dialog{width:min(860px,calc(100% - 28px));max-height:calc(100% - 28px);padding:0;border:1px solid var(--line);border-radius:18px;background:var(--panel);color:var(--ink);box-shadow:0 26px 100px rgba(0,0,0,.35)}dialog::backdrop{background:rgba(5,28,24,.58);backdrop-filter:blur(3px)}.dialog-inner{padding:26px;overflow:auto;max-height:calc(100vh - 28px)}.dialog-heading{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding-bottom:15px;margin-bottom:18px}.dialog-heading h2{margin:3px 0 0;font-family:Georgia,serif}.detail-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px}.detail-item{padding:11px;border-radius:11px;background:var(--sage)}.detail-item strong,.detail-item span{display:block}.detail-item strong{font-size:.7rem;color:var(--muted);text-transform:uppercase;letter-spacing:.08em}.detail-item span{margin-top:4px;font-size:.88rem;overflow-wrap:anywhere}.detail-section{border-top:1px solid var(--line);padding:14px 0}.detail-section h3{font-size:.95rem;margin:0 0 8px}.meaning-list,.source-list{margin:0;padding-left:20px}.source-list a{color:var(--emerald-2);overflow-wrap:anywhere}.review-section{border-top:2px solid var(--gold);padding-top:18px;margin-top:20px}.review-section h3{font-family:Georgia,serif;font-size:1.35rem;margin:4px 0}.form-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}.review-section form{display:grid;gap:12px;margin-top:15px}.confirmation-label{padding:11px;border:1px dashed var(--gold);border-radius:10px;background:rgba(198,161,91,.09)}.confirmation-label code{display:block;margin-bottom:6px;color:var(--gold)}.review-actions{display:flex;justify-content:flex-end;gap:10px}.review-actions .gold-button{background:var(--gold)}@media(max-width:1050px){.metric-grid{grid-template-columns:repeat(3,1fr)}.filters{grid-template-columns:1fr 1fr}.search-field{grid-column:1/-1}}@media(max-width:760px){.shell{padding:0 14px 20px}.hero-card{grid-template-columns:1fr;padding:25px 20px}.dashboard-grid,.release-grid{grid-template-columns:1fr}.distribution-columns{grid-template-columns:1fr}.metric-grid{grid-template-columns:repeat(2,1fr)}.panel{padding:18px}.filters{grid-template-columns:1fr}.search-field{grid-column:auto}footer{display:grid;gap:6px}.detail-grid{grid-template-columns:1fr 1fr}.form-row{grid-template-columns:1fr}.review-actions{display:grid}.review-actions button{width:100%}.local-chip{font-size:.62rem}.wordmark{font-size:1.15rem}}`;

const clientJs = `(() => {
  const state = { page: 1, pageSize: 12, overview: null, selected: null };
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\\\"":"&quot;","'":"&#39;"}[char]));
  const statusLabel = (value) => value === "human-reviewed" ? "Human reviewed" : value === "source-checked" ? "Source checked" : "Draft";
  const params = () => { const p = new URLSearchParams(); const search = $("search").value.trim(); if (search) p.set("search", search); p.set("status", $("status-filter").value); p.set("origin", $("origin-filter").value); p.set("language", $("language-filter").value); p.set("page", String(state.page)); p.set("pageSize", String(state.pageSize)); return p; };
  const showNotice = (message, error = false) => { const el = $("notice"); el.hidden = !message; el.textContent = message; el.className = error ? "notice error" : "notice"; };
  const fetchJson = async (url, options) => { const response = await fetch(url, options); const body = await response.json(); if (!response.ok) throw new Error(body.error || "Request failed"); return body; };
  const renderMetrics = () => { const i = state.overview.inventory; const c = state.overview.counts; $("inventory").innerHTML = [["Total records", i.total], ["Draft", c.draft], ["Source checked", c["source-checked"]], ["Human reviewed", c["human-reviewed"]], ["Owner decisions", state.overview.decisionCounts.approved + state.overview.decisionCounts["correction-requested"]]].map(([label, value]) => `<article class="metric-card"><span class="metric-label">${escapeHtml(label)}</span><strong class="metric-value">${escapeHtml(value)}</strong></article>`).join(""); $("source-summary").textContent = `${i.application} app · ${i.external ?? 0} owner batch`;
  };
  const renderBars = (id, items) => { const max = Math.max(1, ...items.map((item) => item.count)); $(id).innerHTML = items.slice(0, 8).map((item) => `<div class="bar-row"><span title="${escapeHtml(item.label)}">${escapeHtml(item.label === "und" ? "und · legacy" : item.label)}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.round(item.count / max * 100)}%"></span></span><span class="bar-count">${item.count}</span></div>`).join("") || `<span class="muted">No records</span>`; };
  const renderHealth = () => { const o = state.overview; const errors = o.validation.errors.length; $("validation-badge").textContent = o.validation.ok ? "Schema valid" : `${errors} errors`; $("validation-badge").className = `status-badge ${o.validation.ok ? "ok" : "warn"}`; $("health-summary").innerHTML = [["Missing fields", o.missingFieldWarnings.length], ["Alias collisions", o.aliasCollisions.length], ["Relationship cycles", o.circularRelationships.length], ["Schema errors", errors]].map(([label, value]) => `<span class="health-pill"><strong>${value}</strong>${escapeHtml(label)}</span>`).join(""); const warningItems = o.missingFieldWarnings.slice(0, 80).map((item) => `<div class="issue-item"><strong>${escapeHtml(item.recordId)}</strong> · ${escapeHtml(item.message)}</div>`).join("") || `<span class="muted">No missing-field warnings.</span>`; $("missing-fields").innerHTML = warningItems; $("collisions").innerHTML = o.aliasCollisions.map((item) => `<div class="issue-item"><strong>${escapeHtml(item.key)}</strong> → ${item.recordIds.map(escapeHtml).join(", ")}</div>`).join("") || `<span class="muted">No alias collisions.</span>`; };
  const populateFilters = () => { $("origin-filter").innerHTML = `<option value="all">All origins</option>${state.overview.originDistribution.map((item) => `<option value="${escapeHtml(item.label)}">${escapeHtml(item.label)}</option>`).join("")}`; $("language-filter").innerHTML = `<option value="all">All languages</option>${state.overview.languageDistribution.map((item) => `<option value="${escapeHtml(item.label)}">${escapeHtml(item.label === "und" ? "und · legacy" : item.label)}</option>`).join("")}`; };
  const renderRows = (page) => { $("result-count").textContent = `${page.total} matching`; $("page-label").textContent = `Page ${page.page} of ${page.pageCount}`; $("previous-page").disabled = page.page <= 1; $("next-page").disabled = page.page >= page.pageCount; $("record-rows").innerHTML = page.records.map((record) => { const meaning = record.meanings[0] || {}; const script = [record.nativeSpelling, record.script].filter(Boolean).join(" · "); return `<tr><td><div class="record-name">${escapeHtml(record.bengaliSpelling)} · ${escapeHtml(record.latinSpelling)}</div><div class="record-script">${escapeHtml(script || "Original script not supplied")}</div><div class="record-script">${escapeHtml(record.id)}</div></td><td><div class="meaning-pair"><span class="bn">${escapeHtml(meaning.bn || "—")}</span><span class="en">${escapeHtml(meaning.en || "—")}</span></div></td><td>${record.origin.map(escapeHtml).join(", ")}</td><td><span class="state-pill ${escapeHtml(record.reviewStatus)}">${escapeHtml(statusLabel(record.reviewStatus))}</span>${record.decision ? `<div class="record-script">${escapeHtml(record.decision.decision)}</div>` : ""}</td><td><button class="inspect-button" data-record-id="${escapeHtml(record.id)}" type="button">Inspect</button></td></tr>`; }).join("") || `<tr><td colspan="5" class="muted">No records match these filters.</td></tr>`; document.querySelectorAll("[data-record-id]").forEach((button) => button.addEventListener("click", () => openRecord(button.dataset.recordId))); };
  const loadRecords = async () => { try { renderRows(await fetchJson(`/api/records?${params()}`)); } catch (error) { showNotice(error.message, true); } };
  const renderRelease = async () => { try { const release = await fetchJson("/api/release"); $("release-summary").innerHTML = `<strong>${release.recordCount} approved record${release.recordCount === 1 ? "" : "s"}</strong><code>${escapeHtml(release.releaseVersion)}</code>${release.publicationBlocked ? `<span class="muted">Publication remains blocked until the owner creates a non-empty local candidate.</span>` : `<span class="muted">Candidate is local-only and not published.</span>`}`; } catch (error) { showNotice(error.message, true); } };
  const openRecord = async (id) => { try { const record = await fetchJson(`/api/records/${encodeURIComponent(id)}`); state.selected = record; $("record-dialog-title").textContent = `${record.bengaliSpelling} · ${record.latinSpelling}`; $("record-details").innerHTML = `<div class="detail-grid"><div class="detail-item"><strong>ID</strong><span>${escapeHtml(record.id)}</span></div><div class="detail-item"><strong>Review state</strong><span>${escapeHtml(statusLabel(record.reviewStatus))}</span></div><div class="detail-item"><strong>Batch</strong><span>${escapeHtml(record.batchId)}</span></div><div class="detail-item"><strong>Language</strong><span>${escapeHtml(record.language === "und" ? "und · not supplied in legacy record" : record.language)}</span></div><div class="detail-item"><strong>Script</strong><span>${escapeHtml(record.script || "Missing")}</span></div><div class="detail-item"><strong>Origin</strong><span>${record.origin.map(escapeHtml).join(", ")}</span></div></div><div class="detail-section"><h3>Spellings</h3><p><strong>বাংলা:</strong> ${escapeHtml(record.bengaliSpelling)}<br /><strong>Latin:</strong> ${escapeHtml(record.latinSpelling)}<br /><strong>Original/native:</strong> ${escapeHtml(record.nativeSpelling || "Not documented")}</p></div><div class="detail-section"><h3>Paired meanings</h3><ul class="meaning-list">${record.meanings.map((sense) => `<li><strong>${escapeHtml(sense.bn)}</strong> · ${escapeHtml(sense.en)}</li>`).join("") || "<li>Missing</li>"}</ul></div><div class="detail-section"><h3>Sources</h3><ol class="source-list">${record.sources.map((source) => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.claim)}</a><br /><span class="muted">${escapeHtml(source.locator)} · ${escapeHtml(source.bibliographyId)}</span></li>`).join("")}</ol></div><div class="detail-section"><h3>Integrity</h3><p class="muted">Read-only file: ${escapeHtml(record.file)}<br />SHA-256: <code>${escapeHtml(record.recordSha256)}</code>${record.missingFields.length ? `<br />Warnings: ${record.missingFields.map((item) => escapeHtml(item.message)).join(" · ")}` : ""}</p></div>`; $("review-record-id").value = record.id; $("approval-code").textContent = `APPROVE ${record.id}`; $("approval-confirmation").value = ""; $("review-form").reset(); $("review-record-id").value = record.id; $("approval-code").textContent = `APPROVE ${record.id}`; $("record-dialog").showModal(); } catch (error) { showNotice(error.message, true); } };
  const reviewPayload = () => ({ recordId: $("review-record-id").value, reviewer: $("reviewer").value.trim(), reviewedOn: $("reviewed-on").value, sourceLocator: $("source-locator").value.trim(), supportedClaims: $("supported-claims").value.split(/\\r?\\n/).map((value) => value.trim()).filter(Boolean), notes: $("review-notes").value.trim(), confirmation: $("approval-confirmation").value.trim() });
  const submitDecision = async (decision) => { const payload = reviewPayload(); payload.decision = decision; if (!payload.reviewer || !payload.reviewedOn || !payload.sourceLocator || !payload.supportedClaims.length) { showNotice("Reviewer, date, source locator and at least one supported claim are required.", true); return; } if (decision === "approved" && payload.confirmation !== `APPROVE ${payload.recordId}`) { showNotice(`Approval requires typing APPROVE ${payload.recordId} exactly.`, true); return; } if (decision === "correction-requested" && !payload.notes) { showNotice("Add a correction note before queuing this record.", true); return; } try { await fetchJson("/api/decisions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }); $("record-dialog").close(); showNotice(decision === "approved" ? "One record was approved in local editorial state." : "One record was queued for correction."); await refresh(); } catch (error) { showNotice(error.message, true); } };
  const refresh = async () => { state.overview = await fetchJson("/api/overview"); renderMetrics(); renderBars("language-distribution", state.overview.languageDistribution); renderBars("origin-distribution", state.overview.originDistribution); renderHealth(); populateFilters(); await loadRecords(); await renderRelease(); };
  $("search").addEventListener("input", () => { state.page = 1; loadRecords(); }); ["status-filter", "origin-filter", "language-filter"].forEach((id) => $(id).addEventListener("change", () => { state.page = 1; loadRecords(); })); $("previous-page").addEventListener("click", () => { state.page -= 1; loadRecords(); }); $("next-page").addEventListener("click", () => { state.page += 1; loadRecords(); }); $("close-dialog").addEventListener("click", () => $("record-dialog").close()); $("correction-button").addEventListener("click", () => submitDecision("correction-requested")); $("review-form").addEventListener("submit", (event) => { event.preventDefault(); submitDecision("approved"); }); $("export-button").addEventListener("click", async () => { try { const response = await fetch("/api/export"); if (!response.ok) throw new Error("Export failed"); const blob = await response.blob(); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "name-era-release-candidate.json"; anchor.click(); URL.revokeObjectURL(url); showNotice("Local release candidate exported. No public record was published."); } catch (error) { showNotice(error.message, true); } }); $("theme-toggle").addEventListener("click", () => { const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = next; localStorage.setItem("name-era-editor-theme", next); }); const savedTheme = localStorage.getItem("name-era-editor-theme"); if (savedTheme) document.documentElement.dataset.theme = savedTheme; refresh().catch((error) => showNotice(error.message, true));
})();`;
*/

function jsonResponse(response: ServerResponse, status: number, value: unknown, headers: Record<string, string> = {}) {
  const body = JSON.stringify(value);
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  response.end(body);
}

function textResponse(response: ServerResponse, status: number, body: string, contentType: string) {
  response.writeHead(status, { "Content-Type": `${contentType}; charset=utf-8`, "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow, noarchive" });
  response.end(body);
}

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, reject) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => resolveBody(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });
}

function isoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function stringList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean) : [];
}

async function saveDecision(filePath: string, decisions: EditorialDecision[]) {
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(decisions, null, 2)}\n`, "utf8");
}

async function staticResponse(response: ServerResponse, fileName: string, contentType: string) {
  return textResponse(response, 200, await readFile(join(toolRoot, fileName), "utf8"), contentType);
}

async function requestPath(
  response: ServerResponse,
  request: IncomingMessage,
  loadCorpus: () => Promise<Awaited<ReturnType<typeof loadEditorCorpus>>>,
  decisionPath: string,
  correctionPath: string,
  releaseRoot: string,
) {
  const url = new URL(request.url ?? "/", `http://${host}`);
  const corpus = await loadCorpus();
  const decisions = await loadDecisions(decisionPath);

  if (request.method === "GET" && url.pathname === "/") return staticResponse(response, "index.html", "text/html");
  if (request.method === "GET" && url.pathname === "/styles.css") return staticResponse(response, "styles.css", "text/css");
  if (request.method === "GET" && url.pathname === "/client.js") return staticResponse(response, "client.js", "application/javascript");
  if (request.method === "GET" && url.pathname === "/RELEASE_WORKFLOW.md") {
    return staticResponse(response, "RELEASE_WORKFLOW.md", "text/markdown");
  }
  if (request.method === "GET" && url.pathname === "/api/overview") return jsonResponse(response, 200, buildOverview(corpus, decisions));
  if (request.method === "GET" && url.pathname === "/api/release") return jsonResponse(response, 200, releaseSummary(corpus, decisions));
  if (request.method === "GET" && url.pathname === "/api/release-management") {
    const production = await listReleaseHistory(releaseRoot);
    const activeIndex = production.releases.findIndex((release) => release.version === production.activeVersion);
    const previousVersion = activeIndex > 0 ? production.releases[activeIndex - 1]?.version : undefined;
    const previousRecords = previousVersion ? await readReleaseVersionRecords(releaseRoot, previousVersion) : [];
    return jsonResponse(response, 200, { ...buildReleaseManagement(corpus, decisions, previousRecords), production });
  }
  if (request.method === "GET" && url.pathname === "/api/records") {
    return jsonResponse(response, 200, listRecords(corpus, decisions, {
      search: url.searchParams.get("search") ?? "",
      status: url.searchParams.get("status") ?? "all",
      origin: url.searchParams.get("origin") ?? "all",
      language: url.searchParams.get("language") ?? "all",
      page: Number(url.searchParams.get("page") ?? "1"),
      pageSize: Number(url.searchParams.get("pageSize") ?? "12"),
    }));
  }
  if (request.method === "GET" && url.pathname.startsWith("/api/records/")) {
    const id = decodeURIComponent(url.pathname.slice("/api/records/".length));
    const record = corpus.records.find((item) => item.id === id);
    return record ? jsonResponse(response, 200, serializeRecord(record, decisions)) : jsonResponse(response, 404, { error: "Record not found" });
  }
  if (request.method === "GET" && url.pathname === "/api/export") {
    const candidate = buildReleaseCandidate(corpus, decisions);
    return jsonResponse(response, 200, candidate, { "Content-Disposition": `attachment; filename="name-era-release-candidate.json"` });
  }
  if (request.method === "POST" && url.pathname === "/api/decisions") {
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(await readBody(request)) as Record<string, unknown>;
    } catch {
      return jsonResponse(response, 400, { error: "Request body must be valid JSON" });
    }
    const recordId = typeof body.recordId === "string" ? body.recordId.trim() : "";
    const decision = body.decision as DecisionKind;
    const record = corpus.records.find((item) => item.id === recordId);
    const reviewer = typeof body.reviewer === "string" ? body.reviewer.trim() : "";
    const reviewedOn = body.reviewedOn;
    const sourceLocator = typeof body.sourceLocator === "string" ? body.sourceLocator.trim() : "";
    const supportedClaims = stringList(body.supportedClaims);
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const confirmation = typeof body.confirmation === "string" ? body.confirmation.trim() : "";
    if (!record || (decision !== "approved" && decision !== "correction-requested")) return jsonResponse(response, 400, { error: "Choose a real record and a supported decision" });
    if (!reviewer || !isoDate(reviewedOn) || !sourceLocator || supportedClaims.length === 0) return jsonResponse(response, 400, { error: "Reviewer, review date, source locator and supported claims are required" });
    if (decision === "approved" && confirmation !== `APPROVE ${record.id}`) return jsonResponse(response, 400, { error: `Approval requires the exact confirmation APPROVE ${record.id}` });
    if (decision === "correction-requested" && !notes) return jsonResponse(response, 400, { error: "Correction requests require a note" });
    const existing = await loadDecisions(decisionPath);
    const now = new Date().toISOString();
    const next: EditorialDecision = { recordId, decision, reviewer, reviewedOn, supportedClaims, sourceLocator, notes, recordSha256: fingerprintRecord(record.raw), createdAt: existing.find((item) => item.recordId === recordId)?.createdAt ?? now, updatedAt: now };
    await saveDecision(decisionPath, [...existing.filter((item) => item.recordId !== recordId), next].sort((a, b) => a.recordId.localeCompare(b.recordId)));
    return jsonResponse(response, 200, { ok: true, decision: next });
  }
  if (request.method === "POST" && url.pathname === "/api/corrections") {
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(await readBody(request)) as Record<string, unknown>;
    } catch {
      return jsonResponse(response, 400, { error: "Request body must be valid JSON" });
    }
    const recordId = typeof body.recordId === "string" ? body.recordId.trim() : "";
    const record = corpus.records.find((item) => item.id === recordId);
    const note = typeof body.note === "string" ? body.note.trim() : "";
    if (!record || !note) return jsonResponse(response, 400, { error: "Choose a real record and add a correction note" });
    let patch;
    try {
      patch = parseCorrectionPatch(body.patch);
      // Validation is deliberately performed against the original record. The source JSON is never overwritten.
      applyCorrectionOverlay(record.raw, patch);
    } catch (error) {
      return jsonResponse(response, 400, { error: error instanceof Error ? error.message : "Invalid correction overlay" });
    }
    const existing = await loadCorrections(correctionPath);
    const now = new Date().toISOString();
    const next = {
      recordId,
      baseRecordSha256: record.originalRecordSha256,
      patch,
      note,
      createdAt: existing.find((item) => item.recordId === recordId)?.createdAt || now,
      updatedAt: now,
    };
    await mkdir(dirname(correctionPath), { recursive: true });
    await writeFile(correctionPath, `${JSON.stringify([...existing.filter((item) => item.recordId !== recordId), next].sort((a, b) => a.recordId.localeCompare(b.recordId)), null, 2)}\n`, "utf8");
    return jsonResponse(response, 200, { ok: true, correction: next, approvalInvalidated: true });
  }
  if (request.method === "POST" && url.pathname === "/api/release/dry-run") {
    const candidate = buildReleaseCandidate(corpus, decisions);
    return jsonResponse(response, 200, { ...releaseSummary(corpus, decisions), dryRun: true, releaseReady: candidate.recordCount > 0 && candidate.staleApprovalIds.length === 0, blockedReasons: candidate.recordCount === 0 ? ["No current explicit approvals"] : candidate.staleApprovalIds.length > 0 ? ["Stale approval fingerprints"] : [] });
  }
  if (request.method === "POST" && url.pathname === "/api/release/prepare") {
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(await readBody(request)) as Record<string, unknown>;
    } catch {
      return jsonResponse(response, 400, { error: "Request body must be valid JSON" });
    }
    const candidate = buildReleaseCandidate(corpus, decisions, typeof body.version === "string" ? body.version.trim() : undefined);
    if (candidate.recordCount === 0) return jsonResponse(response, 409, { error: "No current explicit approvals are release-ready; nothing was written" });
    const temporaryCandidate = join(toolRoot, ".local", `dashboard-candidate-${candidate.contentSha256}.json`);
    await mkdir(dirname(temporaryCandidate), { recursive: true });
    await writeFile(temporaryCandidate, `${JSON.stringify({ records: candidate.records }, null, 2)}\n`, "utf8");
    try {
      const prepared = await prepareProductionRelease({ inputPaths: [temporaryCandidate], releaseRoot, version: candidate.releaseVersion, confirmation: typeof body.confirmation === "string" ? body.confirmation : undefined });
      return jsonResponse(response, 200, prepared);
    } catch (error) {
      return jsonResponse(response, 400, { error: error instanceof Error ? error.message : "Release preparation failed" });
    } finally {
      await rm(temporaryCandidate, { force: true });
    }
  }
  return jsonResponse(response, 404, { error: "Not found" });
}

export function createEditorServer(options: { root?: string; port?: number; externalInput?: string; decisionPath?: string; correctionPath?: string; releaseRoot?: string } = {}) {
  const root = options.root ?? projectRoot;
  const statePath = options.decisionPath ?? decisionFile;
  const correctionStatePath = options.correctionPath ?? correctionFile;
  const releaseStateRoot = options.releaseRoot ?? productionRoot;
  const loadCorpus = async () => loadEditorCorpus(root, options.externalInput, await loadCorrections(correctionStatePath));
  const corpusPromise = loadCorpus();
  const decisionsPromise = loadDecisions(statePath);
  const server = createServer((request, response) => {
    requestPath(response, request, loadCorpus, statePath, correctionStatePath, releaseStateRoot).catch((error: unknown) => jsonResponse(response, 500, { error: error instanceof Error ? error.message : "Editor server error" }));
  });
  return { server, host, port: options.port ?? Number(process.env.EDITOR_PORT ?? defaultPort), corpusPromise, decisionsPromise, correctionsPromise: loadCorrections(correctionStatePath) };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const portArgIndex = process.argv.indexOf("--port");
  const port = portArgIndex >= 0 ? Number(process.argv[portArgIndex + 1]) : Number(process.env.EDITOR_PORT ?? defaultPort);
  const editor = createEditorServer({ port });
  editor.server.listen(editor.port, host, () => console.log(`Name Era editorial dashboard: http://${host}:${editor.port}`));
  editor.server.on("error", (error) => { console.error(error); process.exitCode = 1; });
}
