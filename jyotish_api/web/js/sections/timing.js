/* Timing section: Vimshottari dasha, sidereal transits, lunar day-quality,
   Ashtakavarga transit potency, and Saturn cycles for one civil date.
   Replaces the Phase 3 stub. Fetches /timing/telemetry lazily via loadSection,
   cached in sessionStorage with the birth hash + target_date as the key. */

import { badge, el, glyph, kv, nextRenderToken, renderTokenIs, todayISO } from "../util.js";
import { birth } from "../state.js";
import { ApiError, loadSection } from "../api.js";
import { attachExplainButton } from "../explain.js";

const PLANET_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

export const render = async function render(pane) {
  const token = nextRenderToken();

  if (!birth()) {
    if (!renderTokenIs(token)) return;
    pane.replaceChildren(
      el("h2", {}, "Timing"),
      el("p", { class: "muted" }, "Enter your birth details above and load a chart — then this section fills in."),
    );
    return;
  }

  if (!renderTokenIs(token)) return;
  pane.replaceChildren(
    el("h2", {}, "Timing"),
    el("p", { class: "pending" }, "Computing dasha, transits and lunar trigger…"),
  );
  if (!renderTokenIs(token)) return;

  let data;
  try {
    data = await loadSection("timing", { target_date: todayISO() });
    if (!renderTokenIs(token)) return;
  } catch (err) {
    if (!renderTokenIs(token)) return;
    const message = err instanceof ApiError ? err.message : String(err?.message ?? err);
    pane.replaceChildren(
      el("h2", {}, "Timing"),
      el("p", { class: "error-card" }, `Could not load timing: ${message}`),
    );
    return;
  }

  const ts = data.target_timestamp || {};
  const dasha = data.active_dasha || {};
  const transits = data.transits || {};
  const lunar = data.daily_lunar_trigger || {};
  const saturn = data.saturn_cycles || {};
  const ss = saturn.sade_sati || {};
  const ash = saturn.ashtama_shani || {};
  const kan = saturn.kantaka_shani || {};
  const filter = (data.ashtakavarga && data.ashtakavarga.transit_filter_status) || {};

  /* Dasha strip */
  const period = dasha.active_period_string || "—";
  const dashaCard = el("article", { class: "dasha-card" },
    el("h3", {}, "Running daśā"),
    el("div", { class: "dasha-string" }, period),
    el("div", { class: "dasha-parts" },
      kv("Mahādaśā", dasha.mahadasha || "—"),
      kv("Antardaśā", dasha.antardasha || "—"),
      kv("Pratyantardaśā", dasha.pratyantardasha || "—"),
    ),
    el("p", { class: "muted sub" },
      `For ${ts.local?.slice(0, 16) || "today"} (${ts.timezone || ""})`),
  );

  /* Transits table */
  const transitRows = PLANET_ORDER.map((name) => {
    const t = transits[name];
    if (!t) return null;
    return el("tr", {},
      el("td", {}, `${name} ${glyph(t.sign || "")}`),
      el("td", {}, t.sign || "—"),
      el("td", { class: "num" },
        Number(t.degree_in_sign ?? 0).toFixed(2) + "°"),
      el("td", { class: "num" }, t.house_from_lagna != null ? String(t.house_from_lagna) : "—"),
      el("td", { class: "num" }, t.house_from_moon != null ? String(t.house_from_moon) : "—"),
      el("td", {}, t.is_retrograde ? badge("Rx", "bad") : "—"),
    );
  }).filter(Boolean);

  const transitsCard = el("article", { class: "transits-card span-all" },
    el("h3", {}, "Transits (gochara)"),
    el("div", { class: "table-wrap" },
      el("table", { class: "data" },
        el("thead", {},
          el("tr", {},
            el("th", {}, "Graha"),
            el("th", {}, "Sign"),
            el("th", { class: "num" }, "Degree"),
            el("th", { class: "num" }, "Hse ♐"),
            el("th", { class: "num" }, "Hse ☽"),
            el("th", {}, "Status"),
          )
        ),
        el("tbody", {}, ...transitRows),
      ),
    ),
  );

  /* Lunar trigger */
  const lunarCard = el("article", { class: "lunar-card" },
    el("h3", {}, "Lunar day-quality"),
    kv("Tara Bala", lunar.tara_bala || "—"),
    kv("House from natal Moon", lunar.house_from_natal_moon != null ? String(lunar.house_from_natal_moon) : "—"),
    el("div", { class: "badge-row" },
      badge(lunar.is_tara_favorable ? "Favorable" : "Unfavorable",
        lunar.is_tara_favorable ? "neutral" : "bad"),
      badge(lunar.is_chandrashtama ? "Chandrashtama" : "Chandrashtama not active",
        lunar.is_chandrashtama ? "bad" : "neutral"),
    ),
    el("p", { class: "muted sub" },
      lunar.is_chandrashtama
        ? "Transit Moon in the 8th from natal Moon — emotionally volatile; avoid major decisions."
        : "Day-quality read from Tara Bala and the Moon's house from natal Moon."),
  );

  /* Saturn cycles */
  const saturnCell = (label, active, detail) =>
    el("div", {},
      el("div", { class: "muted sub" }, label),
      el("div", { class: `saturn-status ${active ? "is-active" : "is-idle"}` },
        active ? "Active" : "Not active"),
      el("div", { class: "muted tiny" }, detail),
    );

  const saturnCard = el("article", { class: "saturn-card" },
    el("h3", {}, "Saturn cycles"),
    el("div", { class: "saturn-grid" },
      saturnCell("Sade Sati", !!ss.current_status,
        `${ss.current_phase ? "Phase: " + ss.current_phase + " · " : ""}Next: ${ss.next_ingress_date || "—"}`),
      saturnCell("Ashtama Shani (8th from Moon)", !!ash.is_active,
        `Next: ${ash.next_ingress_date || "—"}`),
      saturnCell("Kantaka Shani (4th)", !!kan.is_active,
        `Next: ${kan.next_ingress_date || "—"}`),
    ),
  );

  /* Ashtakavarga transit filter — potency labels only, no raw bindus */
  const filterEntries = Object.entries(filter);
  const potencyClass = (text) => {
    const t = String(text || "").toLowerCase();
    if (t.startsWith("weak")) return "is-weak";
    if (t.startsWith("strong") || t.startsWith("average")) return "is-strong";
    return "";
  };
  const filterCard = el("article", { class: "filter-card span-all" },
    el("h3", {}, "Transit potency (ṣaṭṭvāṃśa filter)"),
    el("p", { class: "muted sub" },
      "Judged by sign strength (SAV), not house alone. 32+ protects; 24 or less is weak."),
    el("div", { class: "filter-grid" },
      ...filterEntries.map(([key, v]) =>
        el("div", { class: "filter-pill" },
          el("div", { class: "muted tiny" }, key.replace(/_/g, " ")),
          el("div", { class: `filter-potency ${potencyClass(v.transit_potency)}` },
            v.transit_potency || "—"),
        )
      ),
    ),
  );

  pane.replaceChildren(
    el("h2", {}, "Timing"),
    el("div", { class: "timing-grid" },
      dashaCard, transitsCard, lunarCard, saturnCard, filterCard,
    ),
  );

  if (!renderTokenIs(token)) return;
  attachExplainButton(pane, "timing", data);
};
