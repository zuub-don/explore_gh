// explore_gh dashboard — vanilla JS, no build step.
// Fetches web/index.json + verdict.md files via relative paths.
// Re-render on hash change so back/forward jumps work.

import { marked } from "https://cdn.jsdelivr.net/npm/marked@12.0.0/+esm";

marked.setOptions({ breaks: false, gfm: true });

// Stable color palette for operator attribution segments —
// chosen as varied hues, but all moderate chroma so the bar
// stays subordinate to the ribbon/gauge confidence color.
const ATTR_PALETTE = [
  "var(--a-1)","var(--a-2)","var(--a-3)","var(--a-4)",
  "var(--a-5)","var(--a-6)","var(--a-7)",
];

const state = {
  manifest: null,
  selectedRunId: null,
  selectedTarget: null,
};

// =========================================================
// init
// =========================================================
async function init() {
  setStatus("loading", "loading");
  startClock();
  try {
    const r = await fetch("./index.json", { cache: "no-store" });
    if (!r.ok) throw new Error(`index.json HTTP ${r.status}`);
    const m = await r.json();
    state.manifest = m;
    setStatus("ok", `schema ${m.schema.split("@")[1]}`);
    document.getElementById("foot-gen").textContent = `manifest · ${m.generated_at}`;
    document.getElementById("stat-runs").textContent     = m.run_count;
    document.getElementById("stat-findings").textContent = (m.recent_findings || []).length;
    renderRuns();
    renderStream(m.recent_findings || []);
    pickFromHashOrDefault();
  } catch (e) {
    console.error(e);
    setStatus("err", "load failed");
    document.getElementById("stage-empty").innerHTML = `
      <div class="empty-mark">⚠</div>
      <div class="empty-h">manifest unreachable</div>
      <div class="empty-p">expected <code>web/index.json</code>. run <code>./scripts/build_dashboard.sh</code> from the project root, or serve via <code>python -m http.server 1337</code>.</div>`;
  }
}

function setStatus(stateName, label) {
  const el = document.getElementById("mast-status");
  el.dataset.state = stateName;
  el.querySelector(".txt").textContent = label;
}

function startClock() {
  const tick = () => {
    const d = new Date();
    const z = (n) => String(n).padStart(2, "0");
    document.getElementById("stat-clock").textContent =
      `${z(d.getUTCHours())}:${z(d.getUTCMinutes())}:${z(d.getUTCSeconds())}`;
  };
  tick();
  setInterval(tick, 1000);
}

// =========================================================
// renderers — left rail
// =========================================================
function renderRuns() {
  const list = document.getElementById("run-list");
  const meta = document.getElementById("runs-meta");
  const runs = state.manifest.runs.slice().reverse(); // newest first
  meta.textContent = `${runs.length} total`;
  list.innerHTML = "";
  runs.forEach((r) => {
    const li = document.createElement("li");
    li.className = "run-item";
    li.setAttribute("role", "option");
    li.dataset.runId = r.run_id;
    li.tabIndex = 0;
    const ts = formatRunTs(r.run_id);
    const counts = `${r.finding_count}/${r.target_count}`;
    li.innerHTML = `
      <span class="ts">${ts}</span>
      <span class="meta">${counts}</span>
      <span class="run-conf-row">${renderConfBeads(r.confidence_hist)}</span>
    `;
    li.addEventListener("click", () => selectRun(r.run_id));
    li.addEventListener("keydown", (e) => { if (e.key === "Enter") selectRun(r.run_id); });
    list.appendChild(li);
  });
}

function renderConfBeads(hist) {
  if (!hist) return "";
  const order = ["confirmed", "probable", "clean", "unknown"];
  const beads = [];
  for (const k of order) {
    const n = hist[k] || 0;
    for (let i = 0; i < n; i++) beads.push(`<span class="c-bead" data-c="${k}"></span>`);
  }
  return beads.join("");
}

function renderTargets(run) {
  const list = document.getElementById("target-list");
  const meta = document.getElementById("targets-meta");
  meta.textContent = `${run.targets.length} picks`;
  list.innerHTML = "";
  run.targets.forEach((t) => {
    const conf = (t.finding && t.finding.confidence || "unknown").toLowerCase();
    const li = document.createElement("li");
    li.className = "target-item";
    li.dataset.target = t.target;
    li.setAttribute("role", "option");
    li.tabIndex = 0;
    li.innerHTML = `
      <span class="conf-pill" data-c="${conf}"></span>
      <span class="name">${escapeHtml(t.target)}</span>
      <span class="stars">${formatNum(t.stars)}★</span>
    `;
    li.addEventListener("click", () => selectTarget(t.target));
    li.addEventListener("keydown", (e) => { if (e.key === "Enter") selectTarget(t.target); });
    list.appendChild(li);
  });
}

// =========================================================
// renderers — stream
// =========================================================
function renderStream(findings) {
  const ol = document.getElementById("stream");
  const meta = document.getElementById("stream-meta");
  meta.textContent = findings.length ? `${findings.length} latest` : "0";
  ol.innerHTML = "";
  findings.forEach((f, i) => {
    const conf = (f.confidence || "unknown").toLowerCase();
    const key = (f.evidence && f.evidence.stargazer_joint_flag_rate) || conf;
    const li = document.createElement("li");
    li.className = "stream-item";
    li.style.animationDelay = `${i * 60}ms`;
    if (i === 0) li.dataset.fresh = "true";
    li.innerHTML = `
      <span class="stream-conf" data-c="${conf}">${conf}</span>
      <span class="stream-target">${escapeHtml(f.target)}</span>
      <span class="stream-meta"><span class="key">${escapeHtml(key)}</span><span>${formatRunTs(f.run_id)}</span></span>
    `;
    li.addEventListener("click", () => {
      selectRun(f.run_id);
      selectTarget(f.target);
    });
    ol.appendChild(li);
  });
}

// =========================================================
// selection
// =========================================================
function selectRun(runId) {
  const run = state.manifest.runs.find(r => r.run_id === runId);
  if (!run) return;
  state.selectedRunId = runId;
  state.selectedTarget = null;
  for (const li of document.querySelectorAll(".run-item"))
    li.setAttribute("aria-selected", li.dataset.runId === runId ? "true" : "false");
  renderTargets(run);
  hideStage();
}

async function selectTarget(targetFullName) {
  const run = state.manifest.runs.find(r => r.run_id === state.selectedRunId);
  if (!run) return;
  const t = run.targets.find(x => x.target === targetFullName);
  if (!t) return;
  state.selectedTarget = targetFullName;
  for (const li of document.querySelectorAll(".target-item"))
    li.setAttribute("aria-selected", li.dataset.target === targetFullName ? "true" : "false");

  await renderStage(t);
  updateHash(state.selectedRunId, targetFullName);
}

function hideStage() {
  document.getElementById("stage").hidden = true;
  document.getElementById("stage-empty").hidden = false;
}

// =========================================================
// stage
// =========================================================
async function renderStage(t) {
  document.getElementById("stage-empty").hidden = true;
  const stage = document.getElementById("stage");
  stage.hidden = false;

  const finding = t.finding;
  const conf = (finding?.confidence || "unknown").toLowerCase();

  // ribbon + name + meta
  const ribbon = document.getElementById("t-ribbon");
  ribbon.dataset.conf = conf;
  ribbon.textContent = (finding?.confidence || "unverified").toLowerCase();

  document.getElementById("t-name").textContent = t.target;
  document.getElementById("t-stars").textContent = formatNum(t.stars);
  document.getElementById("t-created").textContent = (t.created_at || "").slice(0, 10);
  document.getElementById("t-lang").textContent = t.language || "—";
  const link = document.getElementById("t-link");
  link.href = `https://github.com/${t.target}`;

  // gauge
  const rate = parseRate(finding?.evidence?.stargazer_joint_flag_rate);
  const gaugeNum = document.getElementById("gauge-num");
  const gaugeFill = document.getElementById("gauge-fill");
  const gaugeTrack = gaugeFill.parentElement;
  gaugeTrack.dataset.conf = conf;
  if (rate == null) {
    gaugeNum.textContent = "—";
    gaugeFill.style.width = "0%";
  } else {
    countUp(gaugeNum, 0, rate, 700, (v) => `${v.toFixed(1).replace(/\.0$/, "")}%`);
    requestAnimationFrame(() => {
      gaugeFill.style.width = `${Math.min(rate, 100)}%`;
    });
  }

  // pre-signals
  renderSignals(t.pre_signals || {});

  // attribution stacked bar
  renderAttribution(finding?.evidence?.operator_attribution || []);

  // evidence kv
  renderEvidence(finding?.evidence || {});

  // verdict markdown
  const verdictLink = document.getElementById("verdict-link");
  if (t.verdict_md_path) {
    verdictLink.href = `../${encodeURI(t.verdict_md_path)}`;
  }
  await renderVerdict(t.verdict_md_path);
}

function renderSignals(sig) {
  const wrap = document.getElementById("signals");
  wrap.innerHTML = "";
  const keys = ["young_account", "single_burst", "is_org", "no_language", "archived", "fork"];
  for (const k of keys) {
    const on = !!sig[k];
    const span = document.createElement("span");
    span.className = "sig";
    span.dataset.on = String(on);
    span.textContent = k.replace(/_/g, " ");
    wrap.appendChild(span);
  }
}

function renderAttribution(attribArr) {
  const bar = document.getElementById("attr-bar");
  const legend = document.getElementById("attr-legend");
  const meta = document.getElementById("attr-meta");
  bar.innerHTML = "";
  legend.innerHTML = "";

  // entries are strings like "clashmeta:3"
  const parsed = attribArr.map((s) => {
    const m = String(s).match(/^([^:]+):(\d+)$/);
    return m ? { name: m[1].replace(/^anchors_/, ""), n: parseInt(m[2], 10) } : null;
  }).filter(Boolean);

  if (!parsed.length) {
    meta.textContent = "no attribution";
    legend.innerHTML = '<li class="attr-empty">no joint-flagged accounts in sample</li>';
    return;
  }

  const total = parsed.reduce((a, b) => a + b.n, 0);
  meta.textContent = `${total} flagged · ${parsed.length} operators`;

  // sort descending by count for clearer bar
  parsed.sort((a, b) => b.n - a.n);

  parsed.forEach((p, i) => {
    const seg = document.createElement("span");
    seg.className = "attr-seg";
    seg.style.background = ATTR_PALETTE[i % ATTR_PALETTE.length];
    seg.title = `${p.name}: ${p.n}`;
    bar.appendChild(seg);

    const li = document.createElement("li");
    li.innerHTML = `
      <span class="swatch" style="background:${ATTR_PALETTE[i % ATTR_PALETTE.length]}"></span>
      <span class="name">${escapeHtml(p.name)}</span>
      <span class="n">${p.n}</span>
    `;
    legend.appendChild(li);
  });

  // animate widths after a frame
  requestAnimationFrame(() => {
    parsed.forEach((p, i) => {
      const seg = bar.children[i];
      seg.style.width = `${(p.n / total) * 100}%`;
    });
  });
}

function renderEvidence(ev) {
  const dl = document.getElementById("kv-evidence");
  dl.innerHTML = "";
  const skip = new Set(["operator_attribution", "stargazer_joint_flag_rate"]);
  // surface specific ordered keys first so the most useful evidence comes first
  const ordered = [
    "ariadne_classification",
    "ariadne_composite",
    "ariadne_identity_score",
    "cohort",
    "cadence_launch_3h_per_hour",
    "cadence_launch_5h",
    "sock_puppet_email",
    "sister_repo_contribution_faker",
    "sister_repo_created",
    "single_author",
    "entropyx_signal_class_pct_null",
    "entropyx_incident_aftershock_pct",
    "operator_persona",
    "owner",
    "contributors",
    "org_age_years",
    "role",
  ];
  const rendered = new Set();
  const emit = (k, v) => {
    if (skip.has(k) || v == null) return;
    rendered.add(k);
    const dt = document.createElement("dt");
    dt.textContent = k.replace(/_/g, " ");
    dl.appendChild(dt);
    const dd = document.createElement("dd");
    dd.appendChild(renderValue(v));
    dl.appendChild(dd);
  };
  for (const k of ordered) if (ev[k] !== undefined) emit(k, ev[k]);
  for (const k of Object.keys(ev)) if (!rendered.has(k)) emit(k, ev[k]);
}

function renderValue(v) {
  if (v == null) return text("—");
  if (Array.isArray(v)) {
    const ul = document.createElement("ul");
    for (const item of v) {
      const li = document.createElement("li");
      li.textContent = typeof item === "object" ? JSON.stringify(item) : String(item);
      ul.appendChild(li);
    }
    return ul;
  }
  if (typeof v === "object") {
    // Inline pairs separated by a wrappable bullet. Each pair is non-breaking
    // internally so values stay attached to their keys, but lines can break
    // between pairs at the bullet.
    const span = document.createElement("span");
    span.className = "kv-inline";
    const entries = Object.entries(v);
    entries.forEach(([k, vv], i) => {
      const pair = document.createElement("span");
      pair.className = "kv-inline-pair";
      const kk = document.createElement("span");
      kk.className = "kv-inline-k";
      kk.textContent = k + " ";
      const vvspan = document.createElement("span");
      vvspan.className = "kv-inline-v";
      vvspan.textContent = typeof vv === "object" ? JSON.stringify(vv) : String(vv);
      pair.appendChild(kk);
      pair.appendChild(vvspan);
      span.appendChild(pair);
      if (i < entries.length - 1) {
        const sep = document.createElement("span");
        sep.className = "kv-inline-sep";
        sep.textContent = " · ";
        span.appendChild(sep);
      }
    });
    return span;
  }
  return text(String(v));
}
function text(s) { const n = document.createElement("span"); n.textContent = s; return n; }

async function renderVerdict(path) {
  const wrap = document.getElementById("verdict-md");
  wrap.innerHTML = '<p style="color:var(--txt-4);font-family:var(--f-mono);font-size:11px">loading verdict.md…</p>';
  if (!path) {
    wrap.innerHTML = '<p style="color:var(--txt-4);font-family:var(--f-mono);font-size:11px">no verdict on disk</p>';
    return;
  }
  try {
    // path is "runs/<ts>/hunts/<slug>/verdict.md" — relative to project root.
    // We're served from project root, web/ is a subdir, so prefix "../" to escape.
    const url = `../${path}`;
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const md = await r.text();
    wrap.innerHTML = marked.parse(md);
  } catch (e) {
    wrap.innerHTML = `<p style="color:var(--c-confirmed);font-family:var(--f-mono);font-size:11px">verdict.md fetch failed: ${escapeHtml(e.message)}</p>`;
  }
}

// =========================================================
// hash routing
// =========================================================
function pickFromHashOrDefault() {
  const h = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (h && state.manifest.runs.length) {
    const [runId, ...rest] = h.split("|");
    const target = rest.join("|");
    const r = state.manifest.runs.find(x => x.run_id === runId);
    if (r) {
      selectRun(runId);
      if (target && r.targets.some(t => t.target === target)) selectTarget(target);
      return;
    }
  }
  const newest = state.manifest.runs[state.manifest.runs.length - 1];
  if (newest) {
    selectRun(newest.run_id);
    // auto-pick the first non-clean target (most interesting) if any
    const probable = newest.targets.find(t => (t.finding?.confidence || "").toUpperCase() !== "CLEAN");
    if (probable) selectTarget(probable.target);
  }
}
function updateHash(runId, target) {
  if (!runId) return;
  const h = target ? `#${encodeURIComponent(runId)}|${encodeURIComponent(target)}` : `#${encodeURIComponent(runId)}`;
  if (location.hash !== h) history.replaceState(null, "", h);
}
window.addEventListener("hashchange", pickFromHashOrDefault);

// =========================================================
// helpers
// =========================================================
function formatNum(n) {
  if (n == null) return "—";
  if (n >= 10000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return n.toLocaleString("en-US");
}
function formatRunTs(rid) {
  // run id: 2026-04-30T03-32-06Z -> 04-30 · 03:32
  const m = rid.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})Z$/);
  if (!m) return rid;
  const [, , mo, d, hh, mm] = m;
  return `${mo}-${d} · ${hh}:${mm}`;
}
function parseRate(str) {
  // "9/30 (30%)" -> 30
  if (!str) return null;
  const m = String(str).match(/(\d+(?:\.\d+)?)\s*%/);
  return m ? parseFloat(m[1]) : null;
}
function countUp(el, from, to, ms, fmt) {
  const start = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 4); // out-quart
  function frame(now) {
    const t = Math.min(1, (now - start) / ms);
    const v = from + (to - from) * ease(t);
    el.textContent = fmt(v);
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// boot
init();
