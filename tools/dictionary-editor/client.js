(() => {
  const state = { page: 1, pageSize: 12, overview: null };
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[char]));
  const statusLabel = (value) => value === "human-reviewed" ? "Human reviewed" : value === "source-checked" ? "Source checked" : "Draft";
  const showNotice = (message, error = false) => { const element = $("notice"); element.hidden = !message; element.textContent = message; element.className = error ? "notice error" : "notice"; };
  const fetchJson = async (url, options) => { const response = await fetch(url, options); const body = await response.json(); if (!response.ok) throw new Error(body.error || "Request failed"); return body; };
  const query = () => { const params = new URLSearchParams(); const search = $("search").value.trim(); if (search) params.set("search", search); params.set("status", $("status-filter").value); params.set("origin", $("origin-filter").value); params.set("language", $("language-filter").value); params.set("page", String(state.page)); params.set("pageSize", String(state.pageSize)); return params; };

  function renderMetrics() {
    const inventory = state.overview.inventory;
    const counts = state.overview.counts;
    $("inventory").innerHTML = [["Total records", inventory.total], ["Draft", counts.draft], ["Source checked", counts["source-checked"]], ["Human reviewed", counts["human-reviewed"]], ["Owner decisions", state.overview.decisionCounts.approved + state.overview.decisionCounts["correction-requested"]]].map(([label, value]) => `<article class="metric-card"><span class="metric-label">${escapeHtml(label)}</span><strong class="metric-value">${escapeHtml(value)}</strong></article>`).join("");
    $("source-summary").textContent = `${inventory.application} app · ${inventory.external} owner batch`;
  }

  function renderBars(id, items) {
    const max = Math.max(1, ...items.map((item) => item.count));
    $(id).innerHTML = items.slice(0, 8).map((item) => `<div class="bar-row"><span title="${escapeHtml(item.label)}">${escapeHtml(item.label === "und" ? "und · legacy" : item.label)}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.round(item.count / max * 100)}%"></span></span><span class="bar-count">${item.count}</span></div>`).join("") || `<span class="muted">No records</span>`;
  }

  function renderHealth() {
    const overview = state.overview;
    const errors = overview.validation.errors.length;
    $("validation-badge").textContent = overview.validation.ok ? "Schema valid" : `${errors} errors`;
    $("validation-badge").className = `status-badge ${overview.validation.ok ? "ok" : "warn"}`;
    $("health-summary").innerHTML = [["Missing fields", overview.missingFieldWarnings.length], ["Alias collisions", overview.aliasCollisions.length], ["Relationship cycles", overview.circularRelationships.length], ["Schema errors", errors]].map(([label, value]) => `<span class="health-pill"><strong>${value}</strong>${escapeHtml(label)}</span>`).join("");
    $("missing-fields").innerHTML = overview.missingFieldWarnings.slice(0, 80).map((item) => `<div class="issue-item"><strong>${escapeHtml(item.recordId)}</strong> · ${escapeHtml(item.message)}</div>`).join("") || `<span class="muted">No missing-field warnings.</span>`;
    $("collisions").innerHTML = overview.aliasCollisions.map((item) => `<div class="issue-item"><strong>${escapeHtml(item.key)}</strong> → ${item.recordIds.map(escapeHtml).join(", ")}</div>`).join("") || `<span class="muted">No alias collisions.</span>`;
  }

  function populateFilters() {
    $("origin-filter").innerHTML = `<option value="all">All origins</option>${state.overview.originDistribution.map((item) => `<option value="${escapeHtml(item.label)}">${escapeHtml(item.label)}</option>`).join("")}`;
    $("language-filter").innerHTML = `<option value="all">All languages</option>${state.overview.languageDistribution.map((item) => `<option value="${escapeHtml(item.label)}">${escapeHtml(item.label === "und" ? "und · legacy" : item.label)}</option>`).join("")}`;
  }

  function renderRows(result) {
    $("result-count").textContent = `${result.total} matching`;
    $("page-label").textContent = `Page ${result.page} of ${result.pageCount}`;
    $("previous-page").disabled = result.page <= 1;
    $("next-page").disabled = result.page >= result.pageCount;
    $("record-rows").innerHTML = result.records.map((record) => {
      const meaning = record.meanings[0] || {};
      const script = [record.nativeSpelling, record.script].filter(Boolean).join(" · ");
      return `<tr><td><div class="record-name">${escapeHtml(record.bengaliSpelling)} · ${escapeHtml(record.latinSpelling)}</div><div class="record-script">${escapeHtml(script || "Original script not supplied")}</div><div class="record-script">${escapeHtml(record.id)}</div></td><td><div class="meaning-pair"><span class="bn">${escapeHtml(meaning.bn || "—")}</span><span class="en">${escapeHtml(meaning.en || "—")}</span></div></td><td>${record.origin.map(escapeHtml).join(", ")}</td><td><span class="state-pill ${escapeHtml(record.reviewStatus)}">${escapeHtml(statusLabel(record.reviewStatus))}</span>${record.decision ? `<div class="record-script">${escapeHtml(record.decision.decision)}</div>` : ""}</td><td><button class="inspect-button" data-record-id="${escapeHtml(record.id)}" type="button">Inspect</button></td></tr>`;
    }).join("") || `<tr><td colspan="5" class="muted">No records match these filters.</td></tr>`;
    document.querySelectorAll("[data-record-id]").forEach((button) => button.addEventListener("click", () => openRecord(button.dataset.recordId)));
  }

  async function loadRecords() { try { renderRows(await fetchJson(`/api/records?${query()}`)); } catch (error) { showNotice(error.message, true); } }

  async function renderRelease() {
    try {
      const release = await fetchJson("/api/release");
      $("release-summary").innerHTML = `<strong>${release.recordCount} approved record${release.recordCount === 1 ? "" : "s"}</strong><code>${escapeHtml(release.releaseVersion)}</code>${release.publicationBlocked ? `<span class="muted">Publication remains blocked until the owner creates a non-empty local candidate.</span>` : `<span class="muted">Candidate is local-only and not published.</span>`}`;
    } catch (error) { showNotice(error.message, true); }
  }

  async function renderReleaseManagement() {
    try {
      const management = await fetchJson("/api/release-management");
      const candidate = management.releaseCandidate;
      $("production-release-badge").textContent = management.releaseReadyRecords > 0 ? "Ready" : "Blocked";
      $("production-release-badge").className = `status-badge ${management.releaseReadyRecords > 0 ? "ok" : "pending"}`;
      $("release-management-metrics").innerHTML = [["Inventory", management.totalInventory], ["Approved", management.approvedRecords], ["Pending", management.pendingRecords], ["Correction queue", management.correctionQueue], ["Release ready", management.releaseReadyRecords]].map(([label, value]) => `<span class="health-pill"><strong>${escapeHtml(value)}</strong>${escapeHtml(label)}</span>`).join("");
      $("release-candidate-detail").innerHTML = `<strong>${candidate.recordCount} record${candidate.recordCount === 1 ? "" : "s"}</strong><code>${escapeHtml(candidate.version)}</code><span class="muted">${candidate.publicationBlocked ? "Blocked until an approved record is ready." : "Dry-run candidate only; no production file has changed."}</span>`;
      $("release-blocked-records").innerHTML = management.blockedRecords.slice(0, 80).map((item) => `<div class="issue-item"><strong>${escapeHtml(item.id)}</strong> · ${item.reasons.map(escapeHtml).join(" · ")}</div>`).join("") || `<span class="muted">No blocked records.</span>`;
      const history = management.production.releases || [];
      $("production-history").innerHTML = history.map((item) => `<div class="issue-item"><strong>${escapeHtml(item.version)}</strong> · ${item.recordCount} records${management.production.activeVersion === item.version ? " · active" : ""}</div>`).join("") || `<span class="muted">No production release has been prepared.</span>`;
      const diff = candidate.diff || { added: [], updated: [], removed: [] };
      $("release-diff").innerHTML = [["Added", diff.added], ["Updated", diff.updated], ["Removed", diff.removed]].map(([label, ids]) => `<div class="issue-item"><strong>${escapeHtml(label)}</strong> · ${ids.length ? ids.map(escapeHtml).join(", ") : "none"}</div>`).join("");
    } catch (error) { showNotice(error.message, true); }
  }

  async function openRecord(id) {
    try {
      const record = await fetchJson(`/api/records/${encodeURIComponent(id)}`);
      $("record-dialog-title").textContent = `${record.bengaliSpelling} · ${record.latinSpelling}`;
      $("record-details").innerHTML = `<div class="detail-grid"><div class="detail-item"><strong>ID</strong><span>${escapeHtml(record.id)}</span></div><div class="detail-item"><strong>Review state</strong><span>${escapeHtml(statusLabel(record.reviewStatus))}</span></div><div class="detail-item"><strong>Batch</strong><span>${escapeHtml(record.batchId)}</span></div><div class="detail-item"><strong>Language</strong><span>${escapeHtml(record.language === "und" ? "und · not supplied in legacy record" : record.language)}</span></div><div class="detail-item"><strong>Script</strong><span>${escapeHtml(record.script || "Missing")}</span></div><div class="detail-item"><strong>Origin</strong><span>${record.origin.map(escapeHtml).join(", ")}</span></div></div><div class="detail-section"><h3>Spellings</h3><p><strong>বাংলা:</strong> ${escapeHtml(record.bengaliSpelling)}<br /><strong>Latin:</strong> ${escapeHtml(record.latinSpelling)}<br /><strong>Original/native:</strong> ${escapeHtml(record.nativeSpelling || "Not documented")}</p></div><div class="detail-section"><h3>Paired meanings</h3><ul class="meaning-list">${record.meanings.map((sense) => `<li><strong>${escapeHtml(sense.bn)}</strong> · ${escapeHtml(sense.en)}</li>`).join("") || "<li>Missing</li>"}</ul></div><div class="detail-section"><h3>Sources</h3><ol class="source-list">${record.sources.map((source) => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.claim)}</a><br /><span class="muted">${escapeHtml(source.locator)} · ${escapeHtml(source.bibliographyId)}</span></li>`).join("")}</ol></div><div class="detail-section"><h3>Integrity</h3><p class="muted">Read-only file: ${escapeHtml(record.file)}<br />SHA-256: <code>${escapeHtml(record.recordSha256)}</code>${record.missingFields.length ? `<br />Warnings: ${record.missingFields.map((item) => escapeHtml(item.message)).join(" · ")}` : ""}</p></div>`;
      $("review-form").reset();
      $("review-record-id").value = record.id;
      $("approval-code").textContent = `APPROVE ${record.id}`;
      const correction = record.correction?.patch || {};
      $("correction-bn").value = correction.bengaliSpelling || "";
      $("correction-en").value = correction.latinSpelling || "";
      $("correction-original").value = correction.nativeSpelling || "";
      $("correction-meaning-bn").value = (correction.meaningBn || []).join("\n");
      $("correction-meaning-en").value = (correction.meaningEn || []).join("\n");
      $("correction-alternatives").value = (correction.alternativeSpellings || []).join("\n");
      $("correction-language").value = correction.language || "";
      $("correction-origin").value = (correction.origin || []).join(", ");
      $("correction-sources").value = correction.sourceReferences ? JSON.stringify(correction.sourceReferences, null, 2) : "";
      $("correction-note").value = record.correction?.note || "";
      $("record-dialog").showModal();
    } catch (error) { showNotice(error.message, true); }
  }

  function reviewPayload() { return { recordId: $("review-record-id").value, reviewer: $("reviewer").value.trim(), reviewedOn: $("reviewed-on").value, sourceLocator: $("source-locator").value.trim(), supportedClaims: $("supported-claims").value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean), notes: $("review-notes").value.trim(), confirmation: $("approval-confirmation").value.trim() }; }

  async function submitDecision(decision) {
    const payload = reviewPayload();
    payload.decision = decision;
    if (!payload.reviewer || !payload.reviewedOn || !payload.sourceLocator || !payload.supportedClaims.length) return showNotice("Reviewer, date, source locator and at least one supported claim are required.", true);
    if (decision === "approved" && payload.confirmation !== `APPROVE ${payload.recordId}`) return showNotice(`Approval requires typing APPROVE ${payload.recordId} exactly.`, true);
    if (decision === "correction-requested" && !payload.notes) return showNotice("Add a correction note before queuing this record.", true);
    try { await fetchJson("/api/decisions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }); $("record-dialog").close(); showNotice(decision === "approved" ? "One record was approved in local editorial state." : "One record was queued for correction."); await refresh(); } catch (error) { showNotice(error.message, true); }
  }

  function lineValues(id) { return $(id).value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean); }

  async function saveCorrection(event) {
    event.preventDefault();
    const patch = {};
    if ($("correction-bn").value.trim()) patch.bengaliSpelling = $("correction-bn").value.trim();
    if ($("correction-en").value.trim()) patch.latinSpelling = $("correction-en").value.trim();
    if ($("correction-original").value.trim()) patch.nativeSpelling = $("correction-original").value.trim();
    const meaningBn = lineValues("correction-meaning-bn");
    const meaningEn = lineValues("correction-meaning-en");
    if (meaningBn.length || meaningEn.length) { patch.meaningBn = meaningBn; patch.meaningEn = meaningEn; }
    const alternatives = lineValues("correction-alternatives");
    if (alternatives.length) patch.alternativeSpellings = alternatives;
    if ($("correction-language").value.trim()) patch.language = $("correction-language").value.trim();
    const origins = $("correction-origin").value.split(",").map((value) => value.trim()).filter(Boolean);
    if (origins.length) patch.origin = origins;
    if ($("correction-sources").value.trim()) {
      try { patch.sourceReferences = JSON.parse($("correction-sources").value); } catch { return showNotice("Source references must be valid JSON.", true); }
    }
    const note = $("correction-note").value.trim();
    if (!Object.keys(patch).length) return showNotice("Add at least one corrected field before saving.", true);
    try { await fetchJson("/api/corrections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recordId: $("review-record-id").value, patch, note }) }); showNotice("Correction overlay saved locally. Any prior approval is now stale and needs fresh review."); $("record-dialog").close(); await refresh(); } catch (error) { showNotice(error.message, true); }
  }

  async function runDryRun() {
    try { const result = await fetchJson("/api/release/dry-run", { method: "POST" }); showNotice(result.releaseReady ? `Dry run passed for ${result.recordCount} record${result.recordCount === 1 ? "" : "s"}. No file was written.` : `Dry run blocked: ${(result.blockedReasons || []).join(", ") || "no current approvals"}.`, !result.releaseReady); await renderReleaseManagement(); } catch (error) { showNotice(error.message, true); }
  }

  async function prepareRelease() {
    const management = await fetchJson("/api/release-management");
    const version = window.prompt("Enter a release version (for example v0.1.0):", management.releaseCandidate.version);
    if (!version) return;
    const confirmation = window.prompt(`Type PREPARE ${version} to create the local production candidate:`);
    if (confirmation === null) return;
    try { await fetchJson("/api/release/prepare", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version, confirmation }) }); showNotice(`Local production candidate ${version} prepared. No commit, push, deploy or publication occurred.`); await refresh(); } catch (error) { showNotice(error.message, true); }
  }

  async function refresh() { state.overview = await fetchJson("/api/overview"); renderMetrics(); renderBars("language-distribution", state.overview.languageDistribution); renderBars("origin-distribution", state.overview.originDistribution); renderHealth(); populateFilters(); await loadRecords(); await renderRelease(); await renderReleaseManagement(); }

  $("search").addEventListener("input", () => { state.page = 1; loadRecords(); });
  ["status-filter", "origin-filter", "language-filter"].forEach((id) => $(id).addEventListener("change", () => { state.page = 1; loadRecords(); }));
  $("previous-page").addEventListener("click", () => { state.page -= 1; loadRecords(); });
  $("next-page").addEventListener("click", () => { state.page += 1; loadRecords(); });
  $("close-dialog").addEventListener("click", () => $("record-dialog").close());
  $("correction-button").addEventListener("click", () => submitDecision("correction-requested"));
  $("review-form").addEventListener("submit", (event) => { event.preventDefault(); submitDecision("approved"); });
  $("correction-form").addEventListener("submit", saveCorrection);
  $("dry-run-button").addEventListener("click", runDryRun);
  $("prepare-release-button").addEventListener("click", prepareRelease);
  $("export-button").addEventListener("click", async () => { try { const response = await fetch("/api/export"); if (!response.ok) throw new Error("Export failed"); const blob = await response.blob(); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "name-era-release-candidate.json"; anchor.click(); URL.revokeObjectURL(url); showNotice("Local release candidate exported. No public record was published."); } catch (error) { showNotice(error.message, true); } });
  $("theme-toggle").addEventListener("click", () => { const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = next; try { localStorage.setItem("name-era-editor-theme", next); } catch { /* local storage may be disabled */ } });
  try { const savedTheme = localStorage.getItem("name-era-editor-theme"); if (savedTheme) document.documentElement.dataset.theme = savedTheme; } catch { /* local storage may be disabled */ }
  refresh().catch((error) => showNotice(error.message, true));
})();
