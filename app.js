(function () {
  "use strict";

  const STORAGE_KEY = "mo_robots_snapshots";
  const SITES_KEY = "mo_robots_sites";
  const TEMPLATES_KEY = "mo_robots_site_templates";
  const MAX_PER_SITE = 20;

  const el = {
    modeRadios: () => document.querySelectorAll('input[name="mode"]'),
    siteSelect: document.getElementById("siteSelect"),
    btnAddSite: document.getElementById("btnAddSite"),
    btnDeleteSite: document.getElementById("btnDeleteSite"),
    benchmarkSelect: document.getElementById("benchmarkSelect"),
    btnLoadBenchmark: document.getElementById("btnLoadBenchmark"),
    urlNoteWrap: document.getElementById("urlNoteWrap"),
    urlNote: document.getElementById("urlNote"),
    statusStrip: document.getElementById("statusStrip"),

    botSelect: document.getElementById("botSelect"),
    btnAddGroup: document.getElementById("btnAddGroup"),
    btnDeleteGroup: document.getElementById("btnDeleteGroup"),
    groupUserAgents: document.getElementById("groupUserAgents"),
    groupPreset: document.getElementById("groupPreset"),
    crawlDelay: document.getElementById("crawlDelay"),
    rulesList: document.getElementById("rulesList"),
    btnAddAllow: document.getElementById("btnAddAllow"),
    btnAddDisallow: document.getElementById("btnAddDisallow"),
    btnClearRules: document.getElementById("btnClearRules"),
    sitemaps: document.getElementById("sitemaps"),
    includeRawExtras: document.getElementById("includeRawExtras"),
    btnAddKnownBot: document.getElementById("btnAddKnownBot"),

    btnImport: document.getElementById("btnImport"),
    btnExportTxt: document.getElementById("btnExportTxt"),
    btnExportJson: document.getElementById("btnExportJson"),
    btnCopy: document.getElementById("btnCopy"),
    btnSaveTemplate: document.getElementById("btnSaveTemplate"),
    btnClearTemplate: document.getElementById("btnClearTemplate"),

    preview: document.getElementById("preview"),
    btnCopyPreview: document.getElementById("btnCopyPreview"),
    btnDownloadPreview: document.getElementById("btnDownloadPreview"),

    aiProvider: document.getElementById("aiProvider"),
    aiKey: document.getElementById("aiKey"),
    aiModel: document.getElementById("aiModel"),
    aiIncludeContext: document.getElementById("aiIncludeContext"),
    aiMessages: document.getElementById("aiMessages"),
    aiPrompt: document.getElementById("aiPrompt"),
    aiSend: document.getElementById("aiSend"),
    aiClear: document.getElementById("aiClear"),

    editor: document.getElementById("editor"),
    gutter: document.getElementById("gutter"),
    btnApplyRaw: document.getElementById("btnApplyRaw"),
    btnResetRawFromPolicy: document.getElementById("btnResetRawFromPolicy"),
    btnClearRaw: document.getElementById("btnClearRaw"),

    validation: document.getElementById("validation"),

    snapList: document.getElementById("snapList"),
    diffA: document.getElementById("diffA"),
    diffB: document.getElementById("diffB"),
    diffOut: document.getElementById("diffOut"),
    btnRestoreDemo: document.getElementById("btnRestoreDemo"),
    btnSaveSnap: document.getElementById("btnSaveSnap"),
    btnRefreshSnaps: document.getElementById("btnRefreshSnaps"),
    btnDiff: document.getElementById("btnDiff"),
  };

  const activeTemplateEl = document.getElementById("activeTemplate");
  const recipesRoot = document.getElementById("recipes");

  function benchmarks() {
    return Array.isArray(window.MO_ROBOTS_BENCHMARKS) ? window.MO_ROBOTS_BENCHMARKS : [];
  }

  function renderBenchmarkSelect() {
    if (!el.benchmarkSelect) return;
    const cur = el.benchmarkSelect.value;
    el.benchmarkSelect.innerHTML = '<option value="">—</option>';
    const items = benchmarks()
      .slice()
      .sort((a, b) => String(a.label || a.host).localeCompare(String(b.label || b.host)));
    for (const b of items) {
      const opt = document.createElement("option");
      opt.value = b.id;
      opt.textContent = b.label || `${b.host} (${b.captured})`;
      el.benchmarkSelect.appendChild(opt);
    }
    if (cur && [...el.benchmarkSelect.options].some((o) => o.value === cur)) el.benchmarkSelect.value = cur;
  }

  function loadBenchmarkById(id) {
    if (!id) return;
    const b = benchmarks().find((x) => x.id === id);
    if (!b?.text) {
      el.validation.innerHTML = '<span class="warn">Benchmark not found.</span>';
      setTimeout(renderValidation, 2000);
      return;
    }
    setModelFromText(b.text);
    if (el.urlNote) el.urlNote.value = b.source || "";
    setActiveRecipe("");
    updateStatus();
  }

  const KNOWN_BOTS = [
    { id: "*", label: "All bots (*)" },
    { id: "Googlebot", label: "Googlebot" },
    { id: "Bingbot", label: "Bingbot" },
    { id: "Applebot", label: "Applebot" },
    { id: "YandexBot", label: "YandexBot" },
    { id: "Baiduspider", label: "Baiduspider" },
    { id: "Bytespider", label: "Bytespider" },
    { id: "PetalBot", label: "PetalBot" },
    { id: "AhrefsBot", label: "AhrefsBot" },
    { id: "SemrushBot", label: "SemrushBot" },
    { id: "MJ12bot", label: "MJ12bot" },
    { id: "Dotbot", label: "Dotbot" },
    { id: "BLEXBot", label: "BLEXBot" },
    { id: "GPTBot", label: "GPTBot" },
    { id: "ClaudeBot", label: "ClaudeBot" },
    { id: "Claude-Web", label: "Claude-Web" },
    { id: "anthropic-ai", label: "anthropic-ai" },
    { id: "CCBot", label: "CCBot" },
    { id: "PerplexityBot", label: "PerplexityBot" },
    { id: "Applebot-Extended", label: "Applebot-Extended" },
    { id: "Google-Extended", label: "Google-Extended" },
  ];

  const state = {
    model: null,
    selectedGroupId: "",
    suppressRawSync: false,
    activeRecipeId: "",
    sites: [],
  };

  const RECIPE_LABELS = {
    mo_lt_baseline: "mo.lt baseline",
    block_ai_scrapers: "Block AI scrapers",
    block_seo_tools: "Block SEO tools",
    block_all: "Block all bots",
    add_sitemap: "Add sitemap",
  };

  function setActiveRecipe(id) {
    state.activeRecipeId = id || "";
    if (activeTemplateEl) {
      const label = state.activeRecipeId ? (RECIPE_LABELS[state.activeRecipeId] || state.activeRecipeId) : "Custom";
      activeTemplateEl.innerHTML = `Active template: <strong>${escapeHtml(label)}</strong>`;
    }
    if (recipesRoot) {
      recipesRoot.querySelectorAll("button[data-recipe]").forEach((b) => {
        const isActive = b.getAttribute("data-recipe") === state.activeRecipeId;
        b.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function isProbablyEmbedded() {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }

  /**
   * Lightweight modal prompts (Notion/iframes often block window.prompt).
   * Returns Promise<string|null>
   */
  function openTextModal({ title, value, multiline }) {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "modal-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");

      const modal = document.createElement("div");
      modal.className = "modal";

      const head = document.createElement("div");
      head.className = "modal-head";
      const h = document.createElement("h3");
      h.textContent = title;
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "Close";
      closeBtn.addEventListener("click", () => cleanup(null));
      head.appendChild(h);
      head.appendChild(closeBtn);

      const body = document.createElement("div");
      body.className = "modal-body";
      const ta = document.createElement(multiline ? "textarea" : "input");
      if (!multiline) {
        ta.type = "text";
      }
      ta.value = value ?? "";
      body.appendChild(ta);

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "Cancel";
      cancel.addEventListener("click", () => cleanup(null));
      const ok = document.createElement("button");
      ok.type = "button";
      ok.className = "primary";
      ok.textContent = "OK";
      ok.addEventListener("click", () => cleanup(ta.value));
      actions.appendChild(cancel);
      actions.appendChild(ok);

      modal.appendChild(head);
      modal.appendChild(body);
      modal.appendChild(actions);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);

      function cleanup(result) {
        overlay.removeEventListener("click", onOverlayClick);
        window.removeEventListener("keydown", onKey);
        overlay.remove();
        resolve(result);
      }

      function onOverlayClick(e) {
        if (e.target === overlay) cleanup(null);
      }

      function onKey(e) {
        if (e.key === "Escape") cleanup(null);
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && multiline) cleanup(ta.value);
      }

      overlay.addEventListener("click", onOverlayClick);
      window.addEventListener("keydown", onKey);
      setTimeout(() => ta.focus(), 0);
    });
  }

  function normalizeNewlines(s) {
    return String(s || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  }

  function splitLines(s) {
    return normalizeNewlines(s).split("\n");
  }

  function dedupeTrim(arr) {
    const out = [];
    const seen = new Set();
    for (const raw of arr || []) {
      const v = String(raw || "").trim();
      if (!v) continue;
      const key = v.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(v);
    }
    return out;
  }

  function hashStr(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
    return (h >>> 0).toString(16);
  }

  function newId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return "id_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  }

  function isBuiltInSite(key) {
    return key === "mo.lt" || key === "shop.mo.lt";
  }

  function defaultSites() {
    return [
      { key: "mo.lt", label: "mo.lt" },
      { key: "shop.mo.lt", label: "shop.mo.lt" },
    ];
  }

  function loadSites() {
    try {
      const raw = localStorage.getItem(SITES_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const sites = Array.isArray(parsed) ? parsed : [];
      const merged = [...defaultSites()];
      for (const s of sites) {
        if (!s || typeof s.key !== "string") continue;
        const key = s.key.trim();
        if (!key || merged.some((m) => m.key === key)) continue;
        merged.push({ key, label: String(s.label || key) });
      }
      return merged;
    } catch {
      return defaultSites();
    }
  }

  function saveSites(sites) {
    const custom = (sites || []).filter((s) => s && typeof s.key === "string" && !isBuiltInSite(s.key));
    localStorage.setItem(SITES_KEY, JSON.stringify(custom));
  }

  function getSiteKey() {
    return el.siteSelect?.value || "mo.lt";
  }

  function getDisplaySite() {
    const key = getSiteKey();
    const found = (state.sites || []).find((s) => s.key === key);
    return found?.label || key;
  }

  function isDemoMode() {
    return document.querySelector('input[name="mode"]:checked')?.value === "demo";
  }

  function demoTextForSite() {
    const site = getSiteKey();
    const D = window.MO_ROBOTS_DEMO;
    if (!D) return "# Missing demo-data.js\n";
    if (site === "mo.lt") return D.moLt;
    if (site === "shop.mo.lt") return D.shopMoLt;
    return D.custom;
  }

  function getSelectedSite() {
    return getSiteKey();
  }

  function renderSitesSelect() {
    state.sites = loadSites();
    const cur = el.siteSelect.value || "mo.lt";
    el.siteSelect.innerHTML = "";
    for (const s of state.sites) {
      const opt = document.createElement("option");
      opt.value = s.key;
      opt.textContent = s.label || s.key;
      el.siteSelect.appendChild(opt);
    }
    if ([...el.siteSelect.options].some((o) => o.value === cur)) el.siteSelect.value = cur;
    else el.siteSelect.value = state.sites[0]?.key || "mo.lt";
    el.btnDeleteSite.disabled = isBuiltInSite(el.siteSelect.value);
  }

  function updateRouterUI() {
    const live = !isDemoMode();
    el.urlNoteWrap.hidden = !live;
    el.btnRestoreDemo.disabled = !isDemoMode();
    el.btnDeleteSite.disabled = isBuiltInSite(getSiteKey());
  }

  function updateStatus() {
    const mode = isDemoMode() ? "Demo" : "Live (paste)";
    const site = getDisplaySite();
    const ver = window.MO_ROBOTS_DEMO?.version || "?";
    el.statusStrip.textContent = isDemoMode()
      ? `Site: ${site} · Mode: ${mode} · Template v${ver}`
      : `Site: ${site} · Mode: ${mode} · Paste production content (CORS note above)`;
  }

  function updateGutterFromText(text) {
    const n = Math.max(1, splitLines(text).length);
    el.gutter.textContent = Array.from({ length: n }, (_, i) => String(i + 1)).join("\n");
  }

  function syncGutterScroll() {
    el.gutter.scrollTop = el.editor.scrollTop;
  }

  function newModel() {
    return {
      version: 1,
      sitemaps: [],
      groups: [
        {
          id: newId(),
          userAgents: ["*"],
          rules: [{ type: "Disallow", path: "" }],
          crawlDelay: null,
        },
      ],
      rawExtras: [],
    };
  }

  function renderRobots(model) {
    const lines = [];
    const sitemaps = dedupeTrim(model.sitemaps);
    for (const sm of sitemaps) lines.push(`Sitemap: ${sm}`);
    if (sitemaps.length) lines.push("");

    for (const g of model.groups || []) {
      const uas = dedupeTrim(g.userAgents);
      if (uas.length === 0) continue;
      for (const ua of uas) lines.push(`User-agent: ${ua}`);
      const cd = g.crawlDelay;
      if (Number.isFinite(cd) && cd !== null) lines.push(`Crawl-delay: ${Math.max(0, Math.trunc(cd))}`);
      for (const r of g.rules || []) {
        const type = r?.type === "Allow" ? "Allow" : "Disallow";
        const path = String(r?.path ?? "").trim();
        lines.push(`${type}: ${path}`);
      }
      lines.push("");
    }

    if (Array.isArray(model.rawExtras) && model.rawExtras.length) {
      lines.push("# --- Raw extras (preserved on import) ---");
      for (const raw of model.rawExtras) lines.push(String(raw));
      lines.push("");
    }

    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    return lines.join("\n") + "\n";
  }

  function parseRobots(text, { preserveRawExtras }) {
    const lines = splitLines(text);
    const model = { version: 1, sitemaps: [], groups: [], rawExtras: [] };
    let cur = null;
    let seenAnyUserAgent = false;

    function ensureGroup() {
      if (!cur) {
        cur = { id: newId(), userAgents: [], rules: [], crawlDelay: null };
        model.groups.push(cur);
      }
      return cur;
    }

    for (const original of lines) {
      const line = original.trim();
      if (!line) continue;
      if (line.startsWith("#")) {
        if (preserveRawExtras) model.rawExtras.push(original);
        continue;
      }
      const m = /^\s*([A-Za-z][A-Za-z-]*)\s*:\s*(.*)\s*$/.exec(original);
      if (!m) {
        if (preserveRawExtras) model.rawExtras.push(original);
        continue;
      }
      const key = m[1].toLowerCase();
      const value = m[2];

      if (key === "sitemap") {
        model.sitemaps.push(value.trim());
        continue;
      }
      if (key === "user-agent") {
        seenAnyUserAgent = true;
        if (!cur || (cur.userAgents.length && cur.rules.length)) {
          cur = { id: newId(), userAgents: [], rules: [], crawlDelay: null };
          model.groups.push(cur);
        } else {
          ensureGroup();
        }
        cur.userAgents.push(value.trim());
        continue;
      }
      if (key === "allow" || key === "disallow") {
        ensureGroup();
        cur.rules.push({ type: key === "allow" ? "Allow" : "Disallow", path: value.trim() });
        continue;
      }
      if (key === "crawl-delay") {
        ensureGroup();
        const n = Number(value.trim());
        cur.crawlDelay = Number.isFinite(n) ? n : null;
        continue;
      }

      if (preserveRawExtras) model.rawExtras.push(original);
    }

    if (!seenAnyUserAgent) {
      model.groups.push({ id: newId(), userAgents: ["*"], rules: [{ type: "Disallow", path: "" }], crawlDelay: null });
    }

    model.sitemaps = dedupeTrim(model.sitemaps);
    for (const g of model.groups) {
      g.userAgents = dedupeTrim(g.userAgents);
      g.rules = (g.rules || []).filter((r) => r && (r.type === "Allow" || r.type === "Disallow") && typeof r.path === "string");
      if (g.crawlDelay === "" || g.crawlDelay === undefined) g.crawlDelay = null;
    }
    return model;
  }

  function getPreviewText() {
    return state.model ? renderRobots(state.model) : "";
  }

  function validateRobots(text) {
    const messages = [];
    const bytes = new Blob([text]).size;
    if (bytes > 450 * 1024) {
      messages.push({ level: "warn", text: `Large file (~${Math.round(bytes / 1024)} KB). Google ignores robots.txt beyond ~500 KB.` });
    }
    if (!text.trim()) {
      messages.push({ level: "warn", text: "Empty file." });
      return messages;
    }
    if (!/\bUser-agent\s*:/i.test(text)) {
      messages.push({ level: "warn", text: 'No "User-agent:" directive found.' });
    }
    const lines = splitLines(text);
    let seenUserAgent = false;
    const directive = /^\s*(Allow|Disallow)\s*:/i;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (/^\s*User-agent\s*:/i.test(lines[i])) {
        seenUserAgent = true;
        continue;
      }
      if (!seenUserAgent && directive.test(line)) {
        messages.push({ level: "warn", text: `Line ${i + 1}: Allow/Disallow appears before any User-agent group (unusual).` });
        break;
      }
    }
    if (messages.length === 0) messages.push({ level: "ok", text: "Basic checks passed." });
    return messages;
  }

  function renderValidation() {
    const msgs = validateRobots(getPreviewText());
    el.validation.innerHTML = msgs.map((m) => `<span class="${m.level}">${escapeHtml(m.text)}</span>`).join("<br/>");
  }

  function ensureSelectedGroup() {
    const groups = state.model?.groups || [];
    if (!groups.length) return;
    if (!state.selectedGroupId || !groups.some((g) => g.id === state.selectedGroupId)) state.selectedGroupId = groups[0].id;
  }

  function getSelectedGroup() {
    ensureSelectedGroup();
    return (state.model?.groups || []).find((g) => g.id === state.selectedGroupId) || null;
  }

  function syncPreviewAndRaw() {
    const preview = getPreviewText();
    el.preview.textContent = preview;
    if (!state.suppressRawSync) {
      el.editor.value = preview;
      updateGutterFromText(preview);
    }
    renderValidation();
  }

  function renderGroupSelect() {
    ensureSelectedGroup();
    const groups = state.model?.groups || [];
    el.botSelect.innerHTML = "";
    for (const g of groups) {
      const label = dedupeTrim(g.userAgents).join(", ") || "(empty user-agent)";
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = label.length > 70 ? label.slice(0, 67) + "…" : label;
      el.botSelect.appendChild(opt);
    }
    el.botSelect.value = state.selectedGroupId || "";
  }

  function derivePreset(group) {
    const rules = group.rules || [];
    const onlyBlockAll = rules.length === 1 && rules[0].type === "Disallow" && String(rules[0].path).trim() === "/";
    const onlyAllowAll = rules.length === 1 && rules[0].type === "Disallow" && String(rules[0].path).trim() === "";
    if (onlyBlockAll) return "block_all";
    if (onlyAllowAll) return "allow_all";
    return "custom";
  }

  function applyPreset(group, preset) {
    if (preset === "block_all") group.rules = [{ type: "Disallow", path: "/" }];
    if (preset === "allow_all") group.rules = [{ type: "Disallow", path: "" }];
  }

  function renderRulesList(group) {
    el.rulesList.innerHTML = "";
    const rules = group.rules || [];
    if (!rules.length) {
      el.rulesList.innerHTML = '<div class="hint">No rules yet. Add Allow/Disallow above.</div>';
      return;
    }
    rules.forEach((r, idx) => {
      const row = document.createElement("div");
      row.className = "rule-row";

      const sel = document.createElement("select");
      sel.innerHTML = '<option value="Allow">Allow</option><option value="Disallow">Disallow</option>';
      sel.value = r.type === "Allow" ? "Allow" : "Disallow";
      sel.addEventListener("change", () => {
        r.type = sel.value === "Allow" ? "Allow" : "Disallow";
        syncPreviewAndRaw();
      });

      const input = document.createElement("input");
      input.type = "text";
      input.value = r.path ?? "";
      input.placeholder = sel.value === "Allow" ? "/public/" : "/private/";
      input.addEventListener("input", () => {
        r.path = input.value;
        syncPreviewAndRaw();
      });

      const del = document.createElement("button");
      del.type = "button";
      del.className = "danger";
      del.textContent = "×";
      del.title = "Delete rule";
      del.addEventListener("click", () => {
        group.rules.splice(idx, 1);
        renderRulesList(group);
        syncPreviewAndRaw();
      });

      row.appendChild(sel);
      row.appendChild(input);
      row.appendChild(del);
      el.rulesList.appendChild(row);
    });
  }

  function renderPolicyForm() {
    const g = getSelectedGroup();
    if (!g) return;
    el.groupUserAgents.value = (g.userAgents || []).join("\n");
    el.groupPreset.value = derivePreset(g);
    el.crawlDelay.value = g.crawlDelay === null || g.crawlDelay === undefined ? "" : String(g.crawlDelay);
    el.sitemaps.value = (state.model.sitemaps || []).join("\n");
    renderRulesList(g);
    syncPreviewAndRaw();
  }

  function setModelFromText(text) {
    state.model = parseRobots(text, { preserveRawExtras: !!el.includeRawExtras?.checked });
    state.selectedGroupId = state.model.groups[0]?.id || "";
    renderGroupSelect();
    renderPolicyForm();
  }

  // snapshots
  function loadSnapshots() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveSnapshots(arr) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
  }

  function saveSnapshot() {
    const siteKey = getSiteKey();
    const body = getPreviewText();
    const snap = {
      id: newId(),
      siteKey,
      siteLabel: getDisplaySite(),
      mode: isDemoMode() ? "demo" : "live",
      urlNote: el.urlNote.value.trim(),
      body,
      savedAt: new Date().toISOString(),
      hash: hashStr(body),
    };
    let all = loadSnapshots();
    const sameSite = all.filter((x) => x.siteKey === siteKey);
    const rest = all.filter((x) => x.siteKey !== siteKey);
    sameSite.unshift(snap);
    all = rest.concat(sameSite.slice(0, MAX_PER_SITE));
    saveSnapshots(all);
    renderSnapList();
    populateDiffSelects();
  }

  function deleteSnapshot(id) {
    saveSnapshots(loadSnapshots().filter((x) => x.id !== id));
    renderSnapList();
    populateDiffSelects();
  }

  function renderSnapList() {
    const siteKey = getSiteKey();
    const items = loadSnapshots().filter((x) => x.siteKey === siteKey).sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
    el.snapList.innerHTML = "";
    if (items.length === 0) {
      el.snapList.innerHTML = '<li class="hint">No snapshots for this site.</li>';
      return;
    }
    for (const s of items) {
      const li = document.createElement("li");
      const dt = new Date(s.savedAt).toLocaleString();
      const btnLoad = document.createElement("button");
      btnLoad.type = "button";
      btnLoad.className = "linkish";
      btnLoad.textContent = `${dt} · ${s.mode} · ${s.hash.slice(0, 8)}`;
      btnLoad.addEventListener("click", () => {
        setModelFromText(s.body);
        el.urlNote.value = s.urlNote || "";
      });
      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "danger";
      btnDel.textContent = "×";
      btnDel.title = "Delete";
      btnDel.addEventListener("click", () => deleteSnapshot(s.id));
      li.appendChild(btnLoad);
      li.appendChild(btnDel);
      el.snapList.appendChild(li);
    }
  }

  function populateDiffSelects() {
    const siteKey = getSiteKey();
    const items = loadSnapshots().filter((x) => x.siteKey === siteKey).sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
    for (const sel of [el.diffA, el.diffB]) {
      const cur = sel.value;
      sel.innerHTML = '<option value="">—</option>';
      for (const s of items) {
        const opt = document.createElement("option");
        opt.value = s.id;
        opt.textContent = `${new Date(s.savedAt).toLocaleString()} (${s.hash.slice(0, 8)})`;
        sel.appendChild(opt);
      }
      if ([...sel.options].some((o) => o.value === cur)) sel.value = cur;
    }
  }

  function diffLines(aText, bText) {
    const a = splitLines(aText);
    const b = splitLines(bText);
    const n = a.length;
    const m = b.length;
    const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
    const out = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
        out.push({ type: "same", line: a[i - 1] });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        out.push({ type: "add", line: b[j - 1] });
        j--;
      } else {
        out.push({ type: "del", line: a[i - 1] });
        i--;
      }
    }
    return out.reverse();
  }

  function runDiff() {
    const idA = el.diffA.value;
    const idB = el.diffB.value;
    if (!idA || !idB || idA === idB) {
      el.diffOut.hidden = true;
      el.diffOut.textContent = "";
      return;
    }
    const all = loadSnapshots();
    const sa = all.find((x) => x.id === idA);
    const sb = all.find((x) => x.id === idB);
    if (!sa || !sb) return;
    const parts = diffLines(sa.body, sb.body);
    el.diffOut.innerHTML = parts
      .map((p) => {
        const prefix = p.type === "add" ? "+ " : p.type === "del" ? "- " : "  ";
        return `<span class="${p.type}">${escapeHtml(prefix + p.line)}</span>`;
      })
      .join("\n");
    el.diffOut.hidden = false;
  }

  // actions
  async function copyTxt(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        el.validation.innerHTML = '<span class="ok">Copied to clipboard.</span>';
        setTimeout(renderValidation, 2000);
        return;
      }
    } catch {
      // fall through
    }

    // Fallback for restrictive embeds: show selectable text in a modal
    const picked = await openTextModal({
      title: "Copy manually (clipboard blocked in this embed)",
      value: text,
      multiline: true,
    });
    if (picked === null) return;
    el.validation.innerHTML = '<span class="warn">Clipboard blocked — copy from the dialog above, then close.</span>';
  }

  async function triggerDownload(blob, filename) {
    const a = document.createElement("a");
    a.download = filename;
    a.rel = "noopener";

    // Notion embeds commonly disallow blob: navigations (CSP frame-src blocks blob:).
    // data: URLs avoid blob: while staying fully client-side.
    let href = "";
    if (isProbablyEmbedded()) {
      const text = await blob.text();
      const mime = blob.type || "application/octet-stream";
      href = `data:${mime},${encodeURIComponent(text)}`;
    } else {
      href = URL.createObjectURL(blob);
    }

    a.href = href;
    // Some embedders require the link be in the DOM briefly
    document.body.appendChild(a);
    a.click();
    a.remove();

    if (href.startsWith("blob:")) {
      setTimeout(() => URL.revokeObjectURL(href), 30_000);
    }
  }

  async function downloadTxt() {
    const site = getDisplaySite().replace(/[^\w.-]+/g, "_");
    const blob = new Blob([getPreviewText()], { type: "text/plain;charset=utf-8" });
    try {
      await triggerDownload(blob, `robots-${site}.txt`);
    } catch {
      el.validation.innerHTML =
        '<span class="warn">Download blocked in this embed — open the app in a new tab and try again.</span>';
    }
  }

  async function downloadJson() {
    const site = getDisplaySite().replace(/[^\w.-]+/g, "_");
    const blob = new Blob([JSON.stringify(state.model, null, 2)], { type: "application/json;charset=utf-8" });
    try {
      await triggerDownload(blob, `robots-${site}.json`);
    } catch {
      el.validation.innerHTML =
        '<span class="warn">Download blocked in this embed — open the app in a new tab and try again.</span>';
    }
  }

  async function promptImport() {
    const current = getPreviewText();
    const pasted = await openTextModal({
      title: "Import robots.txt (or JSON model)",
      value: current.slice(0, 20000),
      multiline: true,
    });
    if (pasted === null) return;
    const s = normalizeNewlines(pasted);
    try {
      const maybe = JSON.parse(s);
      if (maybe && typeof maybe === "object" && Array.isArray(maybe.groups)) {
        state.model = maybe;
        state.selectedGroupId = state.model.groups[0]?.id || "";
        renderGroupSelect();
        renderPolicyForm();
        setActiveRecipe("");
        return;
      }
    } catch {
      // ignore
    }
    setModelFromText(s);
    setActiveRecipe("");
  }

  function loadTemplatesMap() {
    try {
      const raw = localStorage.getItem(TEMPLATES_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveTemplatesMap(map) {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(map || {}));
  }

  function saveCurrentAsTemplate() {
    const siteKey = getSiteKey();
    const map = loadTemplatesMap();
    map[siteKey] = { savedAt: new Date().toISOString(), model: state.model };
    saveTemplatesMap(map);
    el.validation.innerHTML = `<span class="ok">Template saved for ${escapeHtml(getDisplaySite())}.</span>`;
    setTimeout(renderValidation, 2000);
  }

  function clearCurrentTemplate() {
    const siteKey = getSiteKey();
    const map = loadTemplatesMap();
    delete map[siteKey];
    saveTemplatesMap(map);
    el.validation.innerHTML = `<span class="ok">Template cleared for ${escapeHtml(getDisplaySite())}.</span>`;
    setTimeout(renderValidation, 2000);
  }

  function loadTemplateForSite(siteKey) {
    const map = loadTemplatesMap();
    const entry = map?.[siteKey];
    if (entry?.model && typeof entry.model === "object" && Array.isArray(entry.model.groups)) {
      state.model = entry.model;
      state.selectedGroupId = state.model.groups[0]?.id || "";
      renderGroupSelect();
      renderPolicyForm();
      setActiveRecipe("");
      return true;
    }
    return false;
  }

  async function addSite() {
    const label = await openTextModal({
      title: "Add site",
      value: "",
      multiline: false,
    });
    if (label === null) return;
    const key = label.trim();
    if (!key) return;
    const sites = loadSites();
    if (sites.some((s) => s.key === key)) {
      el.siteSelect.value = key;
      onSiteOrModeChange();
      return;
    }
    sites.push({ key, label: key });
    saveSites(sites);
    renderSitesSelect();
    el.siteSelect.value = key;
    onSiteOrModeChange();
  }

  function deleteSite() {
    const key = getSiteKey();
    if (isBuiltInSite(key)) return;
    const sites = loadSites().filter((s) => s.key !== key);
    saveSites(sites);
    const t = loadTemplatesMap();
    delete t[key];
    saveTemplatesMap(t);
    renderSitesSelect();
    onSiteOrModeChange();
  }

  function addGroup() {
    const g = { id: newId(), userAgents: ["NewBot"], rules: [{ type: "Disallow", path: "" }], crawlDelay: null };
    state.model.groups.push(g);
    state.selectedGroupId = g.id;
    renderGroupSelect();
    renderPolicyForm();
  }

  function deleteGroup() {
    if (state.model.groups.length <= 1) return;
    const idx = state.model.groups.findIndex((g) => g.id === state.selectedGroupId);
    if (idx === -1) return;
    state.model.groups.splice(idx, 1);
    state.selectedGroupId = state.model.groups[Math.max(0, idx - 1)].id;
    renderGroupSelect();
    renderPolicyForm();
  }

  function addRule(type) {
    const g = getSelectedGroup();
    if (!g) return;
    g.rules.push({ type: type === "Allow" ? "Allow" : "Disallow", path: "" });
    renderRulesList(g);
    syncPreviewAndRaw();
  }

  function clearRules() {
    const g = getSelectedGroup();
    if (!g) return;
    g.rules = [];
    renderRulesList(g);
    syncPreviewAndRaw();
  }

  async function addKnownBot() {
    const g = getSelectedGroup();
    if (!g) return;
    const menu = KNOWN_BOTS.map((b, i) => `${i + 1}. ${b.id}`).join("\n");
    const pick = await openTextModal({
      title: "Add known bot (enter number)",
      value: "",
      multiline: false,
    });
    if (pick === null) return;
    const n = Number(String(pick).trim());
    if (!Number.isFinite(n) || n < 1 || n > KNOWN_BOTS.length) return;
    g.userAgents = dedupeTrim([...(g.userAgents || []), KNOWN_BOTS[n - 1].id]);
    renderGroupSelect();
    renderPolicyForm();
  }

  function applyModeContent() {
    const siteKey = getSiteKey();
    const loadedTemplate = loadTemplateForSite(siteKey);
    if (!loadedTemplate) {
      if (isDemoMode()) {
        setModelFromText(demoTextForSite());
        setActiveRecipe("");
      } else {
        setModelFromText("# Paste your live robots.txt below.\n# Optional: set URL reference above for your notes.\n\nUser-agent: *\nDisallow:\n");
        setActiveRecipe("");
      }
    }
    updateStatus();
  }

  function upsertGroup({ userAgents, rules, crawlDelay }) {
    const uas = dedupeTrim(userAgents || []);
    if (!uas.length) return;
    const key = uas.join("|").toLowerCase();
    const groups = state.model.groups || [];

    const existing = groups.find((g) => dedupeTrim(g.userAgents).join("|").toLowerCase() === key);
    const target = existing || { id: newId(), userAgents: uas, rules: [], crawlDelay: null };
    target.userAgents = uas;
    if (crawlDelay !== undefined) target.crawlDelay = crawlDelay;
    if (Array.isArray(rules)) {
      target.rules = rules.map((r) => ({ type: r.type === "Allow" ? "Allow" : "Disallow", path: String(r.path ?? "") }));
    }
    if (!existing) groups.push(target);
    state.model.groups = groups;
    return target;
  }

  function ensureBaselineGroup() {
    const groups = state.model.groups || [];
    let base = groups.find((g) => dedupeTrim(g.userAgents).length === 1 && dedupeTrim(g.userAgents)[0] === "*");
    if (!base) {
      base = { id: newId(), userAgents: ["*"], rules: [{ type: "Disallow", path: "" }], crawlDelay: null };
      groups.unshift(base);
      state.model.groups = groups;
    }
    return base;
  }

  function applyRecipe(recipeId) {
    if (!state.model) return;
    const site = getSelectedSite();

    if (recipeId === "block_all") {
      const base = ensureBaselineGroup();
      base.rules = [{ type: "Disallow", path: "/" }];
      setActiveRecipe("block_all");
    }

    if (recipeId === "add_sitemap") {
      const s = [];
      if (site === "mo.lt") s.push("https://mo.lt/sitemap_index.xml");
      else if (site === "shop.mo.lt") s.push("https://shop.mo.lt/sitemap.xml");
      else s.push("https://example.com/sitemap.xml");
      state.model.sitemaps = dedupeTrim([...(state.model.sitemaps || []), ...s]);
      setActiveRecipe("add_sitemap");
    }

    if (recipeId === "block_ai_scrapers") {
      const aiUAs = [
        ["GPTBot"],
        ["ClaudeBot", "Claude-Web", "anthropic-ai"],
        ["PerplexityBot"],
        ["Applebot-Extended"],
        ["Google-Extended"],
        ["CCBot"],
      ];
      for (const uas of aiUAs) upsertGroup({ userAgents: uas, rules: [{ type: "Disallow", path: "/" }] });
      setActiveRecipe("block_ai_scrapers");
    }

    if (recipeId === "block_seo_tools") {
      upsertGroup({
        userAgents: ["AhrefsBot", "SemrushBot", "MJ12bot", "Dotbot", "BLEXBot"],
        rules: [{ type: "Disallow", path: "/" }],
      });
      setActiveRecipe("block_seo_tools");
    }

    if (recipeId === "mo_lt_baseline") {
      // Use the existing canonical file you maintain, so the policy stays consistent with repo guidance.
      // Parse and replace the whole model so users get the known-good baseline.
      if (window.MO_ROBOTS_DEMO?.moLt) {
        setModelFromText(window.MO_ROBOTS_DEMO.moLt);
        setActiveRecipe("mo_lt_baseline");
        return;
      }
    }

    renderGroupSelect();
    renderPolicyForm();
  }

  function getContextPack() {
    if (!state.model) return "";
    const sitemaps = dedupeTrim(state.model.sitemaps);
    const groups = state.model.groups || [];
    const summary = [
      `Site: ${getDisplaySite()}`,
      `Sitemaps: ${sitemaps.length ? sitemaps.join(", ") : "(none)"}`,
      `Groups: ${groups.length}`,
      ...groups.slice(0, 12).map((g, i) => {
        const uas = dedupeTrim(g.userAgents).join(", ") || "(empty)";
        const rules = (g.rules || []).map((r) => `${r.type}:${String(r.path ?? "").trim()}`).slice(0, 6).join(" | ");
        return `- [${i + 1}] UA: ${uas} · Rules: ${rules || "(none)"}`;
      }),
    ].join("\n");
    const preview = getPreviewText();
    return `${summary}\n\n--- robots.txt ---\n${preview}`;
  }

  function addChatMessage(role, text, kind) {
    const div = document.createElement("div");
    div.className = `ai-msg ${kind || role}`;
    div.textContent = text;
    el.aiMessages.appendChild(div);
    el.aiMessages.scrollTop = el.aiMessages.scrollHeight;
  }

  async function callGemini({ apiKey, model, prompt }) {
    const m = model?.trim() || "gemini-2.0-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error?.message || `Gemini error (${res.status})`);
    const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
    return text || "(empty response)";
  }

  async function callOpenAI({ apiKey, model, prompt }) {
    const m = model?.trim() || "gpt-4o-mini";
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: m,
        messages: [
          { role: "system", content: "You are a robots.txt assistant. Give concise, correct guidance. If you suggest edits, provide the exact directives/lines." },
          { role: "user", content: prompt },
        ],
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error?.message || `OpenAI error (${res.status})`);
    return json?.choices?.[0]?.message?.content || "(empty response)";
  }

  async function callAnthropic({ apiKey, model, prompt }) {
    const m = model?.trim() || "claude-3-5-sonnet-latest";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: m,
        max_tokens: 600,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error?.message || `Anthropic error (${res.status})`);
    const text = Array.isArray(json?.content) ? json.content.map((c) => c.text || "").join("") : "";
    return text || "(empty response)";
  }

  async function onAiSend() {
    const provider = el.aiProvider?.value || "gemini";
    const apiKey = (el.aiKey?.value || "").trim();
    const model = (el.aiModel?.value || "").trim();
    const userText = (el.aiPrompt?.value || "").trim();
    if (!userText) return;
    if (!apiKey) {
      addChatMessage("assistant", "Missing API key.", "error");
      return;
    }

    const includeCtx = !!el.aiIncludeContext?.checked;
    const prompt = includeCtx ? `${userText}\n\n${getContextPack()}` : userText;

    el.aiSend.disabled = true;
    addChatMessage("user", userText, "user");
    el.aiPrompt.value = "";
    try {
      let out = "";
      if (provider === "openai") out = await callOpenAI({ apiKey, model, prompt });
      else if (provider === "anthropic") out = await callAnthropic({ apiKey, model, prompt });
      else out = await callGemini({ apiKey, model, prompt });
      addChatMessage("assistant", out, "assistant");
    } catch (e) {
      addChatMessage("assistant", String(e?.message || e), "error");
    } finally {
      el.aiSend.disabled = false;
    }
  }

  function onSiteOrModeChange() {
    updateRouterUI();
    applyModeContent();
    renderSnapList();
    populateDiffSelects();
  }

  // init wiring
  el.editor.addEventListener("input", () => {
    state.suppressRawSync = true;
    updateGutterFromText(el.editor.value);
  });
  el.editor.addEventListener("scroll", syncGutterScroll);

  el.siteSelect.addEventListener("change", onSiteOrModeChange);
  el.modeRadios().forEach((r) => r.addEventListener("change", onSiteOrModeChange));
  el.btnAddSite.addEventListener("click", addSite);
  el.btnDeleteSite.addEventListener("click", deleteSite);
  el.btnLoadBenchmark?.addEventListener("click", () => loadBenchmarkById(el.benchmarkSelect?.value || ""));
  el.benchmarkSelect?.addEventListener("change", () => {
    // Selecting alone should not mutate state; explicit Load keeps it predictable in embeds.
  });

  el.btnRestoreDemo.addEventListener("click", () => {
    if (isDemoMode()) setModelFromText(demoTextForSite());
  });

  el.btnImport.addEventListener("click", promptImport);
  el.btnExportTxt.addEventListener("click", downloadTxt);
  el.btnExportJson.addEventListener("click", downloadJson);
  el.btnCopy.addEventListener("click", () => copyTxt(getPreviewText()));
  el.btnSaveTemplate.addEventListener("click", saveCurrentAsTemplate);
  el.btnClearTemplate.addEventListener("click", clearCurrentTemplate);
  el.btnCopyPreview.addEventListener("click", () => copyTxt(getPreviewText()));
  el.btnDownloadPreview.addEventListener("click", downloadTxt);

  el.btnSaveSnap.addEventListener("click", saveSnapshot);
  el.btnRefreshSnaps.addEventListener("click", () => {
    renderSnapList();
    populateDiffSelects();
  });
  el.btnDiff.addEventListener("click", runDiff);

  el.botSelect.addEventListener("change", () => {
    state.selectedGroupId = el.botSelect.value;
    renderPolicyForm();
  });
  el.btnAddGroup.addEventListener("click", addGroup);
  el.btnDeleteGroup.addEventListener("click", deleteGroup);

  el.groupUserAgents.addEventListener("input", () => {
    const g = getSelectedGroup();
    if (!g) return;
    g.userAgents = dedupeTrim(splitLines(el.groupUserAgents.value));
    renderGroupSelect();
    syncPreviewAndRaw();
  });

  el.groupPreset.addEventListener("change", () => {
    const g = getSelectedGroup();
    if (!g) return;
    applyPreset(g, el.groupPreset.value);
    renderPolicyForm();
  });

  el.crawlDelay.addEventListener("input", () => {
    const g = getSelectedGroup();
    if (!g) return;
    const v = el.crawlDelay.value.trim();
    if (!v) g.crawlDelay = null;
    else {
      const n = Number(v);
      g.crawlDelay = Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : null;
    }
    syncPreviewAndRaw();
  });

  el.sitemaps.addEventListener("input", () => {
    state.model.sitemaps = dedupeTrim(splitLines(el.sitemaps.value));
    syncPreviewAndRaw();
  });

  el.btnAddAllow.addEventListener("click", () => addRule("Allow"));
  el.btnAddDisallow.addEventListener("click", () => addRule("Disallow"));
  el.btnClearRules.addEventListener("click", clearRules);
  el.btnAddKnownBot.addEventListener("click", addKnownBot);

  el.btnApplyRaw.addEventListener("click", () => {
    setModelFromText(el.editor.value);
    setActiveRecipe("");
  });
  el.btnResetRawFromPolicy.addEventListener("click", () => {
    state.suppressRawSync = false;
    syncPreviewAndRaw();
  });
  el.btnClearRaw.addEventListener("click", () => {
    el.editor.value = "";
    updateGutterFromText(el.editor.value);
  });

  el.aiSend.addEventListener("click", onAiSend);
  el.aiPrompt.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) onAiSend();
  });
  el.aiClear.addEventListener("click", () => {
    el.aiMessages.innerHTML = "";
  });

  if (recipesRoot) {
    recipesRoot.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("button[data-recipe]");
      if (!btn) return;
      const id = btn.getAttribute("data-recipe");
      if (!id) return;
      applyRecipe(id);
    });
  }

  // boot
  const openNewTab = document.getElementById("openNewTab");
  if (openNewTab) {
    openNewTab.href = window.location.href;
  }

  renderSitesSelect();
  renderBenchmarkSelect();
  state.model = newModel();
  state.selectedGroupId = state.model.groups[0].id;
  renderGroupSelect();
  renderPolicyForm();
  setActiveRecipe("");
  updateRouterUI();
  applyModeContent();
  renderSnapList();
  populateDiffSelects();
  updateStatus();
})();
