/* Compatibility section: the only two-chart view. Two birth forms (groom +
   bride) compute their own charts (stored as jy_male_chart / jy_female_chart
   so they don't clobber the shared chart), then POST /compatibility/match. */

import { badge, el, glyph, kv, nextRenderToken, renderTokenIs } from "../util.js";
import { birth, chart, get, set } from "../state.js";
import { ApiError, post, postSection } from "../api.js";
import { attachExplainButton } from "../explain.js";

function birthKey(b) { return `${b.dob}|${b.tob}|${b.location}`; }

/* Build a self-contained birth form for one person (role = "male"/"female"). */
function makeForm(role, label) {
  const current = get(role + "_birth") ?? { dob: "", tob: "", location: "" };
  const dob = el("input", { type: "date", required: "required" });
  const tob = el("input", { type: "time", required: "required" });
  const location = el("input", { type: "text", required: "required", placeholder: "Hubli, Karnataka" });
  const btn = el("button", { type: "submit" }, "Calculate chart");
  const chip = el("span", { class: "chart-chip" });
  const form = el("form", { class: "birth-form" },
    el("label", {}, "Birth date", dob),
    el("label", {}, "Birth time", tob),
    el("label", {}, "Birth place", location),
    btn,
    chip,
  );
  form.addEventListener("submit", (e) => e.preventDefault());
  dob.value = current.dob;
  tob.value = current.tob;
  location.value = current.location;

  function updateChip() {
    const c = get(role + "_chart");
    if (!c) { chip.textContent = "No chart loaded yet."; return; }
    const meta = c.metadata ?? c;
    chip.textContent = `Chart loaded — ${meta.dob ?? meta.native_dob ?? ""} ${meta.tob ?? ""} ${meta.location ?? ""}`.trim();
  }
  updateChip();

  async function submit(ev) {
    ev.preventDefault();
    const input = { dob: dob.value, tob: tob.value, location: location.value.trim() };
    if (!input.dob || !input.tob || !input.location) return;
    btn.disabled = true;
    try {
      set(role + "_birth", input);
      const data = await postSection("kundli", {
        dob: input.dob, tob: input.tob, location: input.location,
      });
      set(role + "_chart", data);
      updateChip();
      // try to compute compatibility if both charts present
      await tryCompat(paneRef);
    } catch (err) {
      chip.replaceChildren(el("span", { class: "error-card" }, String(err?.message || err)));
    } finally {
      btn.disabled = false;
    }
  }
  btn.onclick = submit;
  form.addEventListener("submit", submit);

  return { role, label, form, dob, tob, location, btn, chip, updateChip };
}

let paneRef = null;

async function tryCompat(pane) {
  const maleChart = get("male_chart");
  const femaleChart = get("female_chart");
  if (!maleChart || !femaleChart) return;
  const maleBirth = get("male_birth");
  const femaleBirth = get("female_birth");
  const cacheKey = `jy_sec:compatibility`;
  const cached = readCache(cacheKey, maleBirth, femaleBirth);
  let data;
  if (cached) {
    data = cached;
  } else {
    try {
      data = await post(ENDPOINTS_COMPAT, { male_chart: maleChart, female_chart: femaleChart });
    } catch (err) {
      renderError(pane, err);
      return;
    }
    writeCache(cacheKey, maleBirth, femaleBirth, data);
  }
  renderResult(pane, data);
}

const ENDPOINTS_COMPAT = "/compatibility/match";

function readCache(key, maleBirth, femaleBirth) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const c = JSON.parse(raw);
    if (c.maleKey !== birthKey(maleBirth) || c.femaleKey !== birthKey(femaleBirth)) return null;
    return c.data;
  } catch { return null; }
}
function writeCache(key, maleBirth, femaleBirth, data) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ maleKey: birthKey(maleBirth), femaleKey: birthKey(femaleBirth), data }));
  } catch { /* best-effort */ }
}

function renderError(pane, err) {
  const message = err instanceof ApiError ? err.message : String(err?.message ?? err);
  const el2 = pane.querySelector(".compat-result");
  if (el2) el2.replaceChildren(el("p", { class: "error-card" }, `Could not load compatibility: ${message}`));
}

function renderResult(pane, data) {
  const target = pane.querySelector(".compat-result");
  if (!target) return;
  const gun = data.gun_milan_summary || {};
  const kootas = data.ashtakoota_breakdown || {};
  const manglik = data.manglik_analysis || {};
  const syn = data.synastry_flags || {};
  const sev = data.seventh_house_synastry || {};
  const meta = data.meta || {};

  const verdict = gun.verdict || "—";
  const vColor = verdict === "EXCELLENT" ? "var(--ok)"
    : verdict === "GOOD_AND_FAVORABLE" ? "var(--ok)"
    : verdict === "ACCEPTABLE_WITH_DOSHA_REMEDIES" ? "var(--warn)"
    : "var(--bad)";

  const scoreMeter = el("div", { class: "score-meter" },
    el("div", { class: "score-num" }, `${gun.total_score ?? "—"}/${gun.maximum_score ?? 36}`),
    el("div", { class: "score-bar", role: "img", "aria-label": `${gun.percentage ?? 0} percent of 36 guṇas` },
      el("div", { class: "score-fill", style: `width:${(gun.percentage ?? 0)}%` }),
    ),
    el("div", { class: "score-verdict", style: `color:${vColor}` }, verdict),
    el("p", { class: "muted sub" },
      `${gun.percentage ?? "—"}% · ${meta.male_dob ?? "—"} × ${meta.female_dob ?? "—"}`),
  );

  /* Koota breakdown */
  const kootaRows = Object.entries(kootas).map(([name, k]) => {
    const score = k.score ?? 0;
    const max = k.max ?? 0;
    const pct = max > 0 ? (score / max) * 100 : 0;
    return el("tr", {},
      el("td", {}, name),
      el("td", { class: "num" }, `${score}/${max}`),
      el("td", {},
        el("div", { class: "mini-bar" },
          el("div", { class: "mini-fill", style: `width:${pct}%` }))),
    );
  });

  const kootaCard = el("article", { class: "koota-card" },
    el("h3", {}, "Aṣṭakūṭa (36-guṇa)"),
    el("div", { class: "table-wrap" },
      el("table", { class: "data" },
        el("thead", {}, el("tr", {},
          el("th", {}, "Kūṭa"), el("th", { class: "num" }, "Score"), el("th", {}, "Share"))),
        el("tbody", {}, ...kootaRows),
      ),
    ),
  );

  /* Manglik */
  const mCard = (side, info) => el("div", {},
    el("div", { class: "muted tiny" }, side),
    el("div", {}, info.is_manglik ? "Manglik" : "Not Manglik"),
    el("div", { class: "muted tiny" },
      `House from Lagna: ${info.house_from_lagna ?? "—"} · from Moon: ${info.house_from_moon ?? "—"}`),
    info.is_cancelled
      ? el("p", { class: "muted tiny" }, `Cancelled: ${info.cancellation_reason ?? "—"}`)
      : null,
  );
  const manglikCard = el("article", { class: "manglik-card" },
    el("h3", {}, "Manglik analysis"),
    el("div", { class: "split-2" },
      mCard("Groom", manglik.male || {}),
      mCard("Bride", manglik.female || {}),
    ),
    el("div", { class: "badge-row mt-2" },
      badge(manglik.is_mutually_cancelled ? "Mutually cancelled" : "Not mutually cancelled",
        manglik.is_mutually_cancelled ? "ok" : "neutral"),
      badge(manglik.is_compatible ? "Compatible" : "Incompatible",
        manglik.is_compatible ? "ok" : "bad"),
    ),
  );

  /* Synastry flags */
  const flagsCard = el("article", { class: "flags-card" },
    el("h3", {}, "Synastry flags"),
    el("div", { class: "badge-row" },
      badge("Nadi dosha", syn.active_nadi_dosha ? "bad" : "neutral"),
      badge("Bhakoot dosha", syn.active_bhakoot_dosha ? "bad" : "neutral"),
      badge("Gana dosha", syn.active_gana_dosha ? "bad" : "neutral"),
    ),
    el("p", { class: "muted tiny mt-2" },
      "Active doshas are not cancelled by a high guṇa total."),
  );

  /* Seventh house synastry */
  const sevCard = el("article", { class: "sev-card" },
    el("h3", {}, "7th-house synastry"),
    el("div", { class: "split-2" },
      el("div", {},
        el("div", { class: "muted tiny" }, "Groom's 7th"),
        el("div", {}, `${sev.male?.sign ?? "—"} (lord ${sev.male?.lord ?? "—"})`),
        el("div", { class: "muted tiny" },
          `Mars in 7th from Lagna: ${sev.male?.mars_in_seventh_from_lagna ? "yes" : "no"}`),
      ),
      el("div", {},
        el("div", { class: "muted tiny" }, "Bride's 7th"),
        el("div", {}, `${sev.female?.sign ?? "—"} (lord ${sev.female?.lord ?? "—"})`),
        el("div", { class: "muted tiny" },
          `Mars in 7th from Lagna: ${sev.female?.mars_in_seventh_from_lagna ? "yes" : "no"}`),
      ),
    ),
    el("div", { class: "badge-row mt-2" },
      badge("Female Moon in male 7th", sev.female_moon_in_male_seventh ? "ok" : "neutral"),
      badge("Male Moon in female 7th", sev.male_moon_in_female_seventh ? "ok" : "neutral"),
      badge("Female Lagna = male 7th", sev.female_lagna_is_male_seventh ? "ok" : "neutral"),
      badge("Male Lagna = female 7th", sev.male_lagna_is_female_seventh ? "ok" : "neutral"),
    ),
  );

  target.replaceChildren(
    scoreMeter,
    el("div", { class: "compat-grid" },
      kootaCard, manglikCard, flagsCard, sevCard,
    ),
  );
  attachExplainButton(target, "compatibility", data);
}

export async function render(pane) {
  const token = nextRenderToken();
  paneRef = pane;

  if (!renderTokenIs(token)) return;
  pane.replaceChildren(
    el("h2", {}, "Compatibility"),
    el("p", { class: "muted" }, "Two-chart view. Load a chart for both people below, then the match computes automatically."),
  );
  if (!renderTokenIs(token)) return;

  const male = makeForm("male", "Groom");
  const female = makeForm("female", "Bride");
  const result = el("div", { class: "compat-result" });

  pane.replaceChildren(
    el("h2", {}, "Compatibility"),
    el("div", { class: "compat-forms" },
      el("section", { class: "compat-person" }, el("h3", {}, "Groom"), male.form),
      el("section", { class: "compat-person" }, el("h3", {}, "Bride"), female.form),
    ),
    result,
  );
  if (!renderTokenIs(token)) return;

  // If both charts already cached, compute immediately.
  if (get("male_chart") && get("female_chart")) {
    await tryCompat(pane);
  }
  if (!renderTokenIs(token)) return;
}
