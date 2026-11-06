/* Forecast section: 30-day timeline with critical windows highlighted.
   Replaces the Phase 3 stub. Fetches /forecast/window lazily via loadSection,
   cached in sessionStorage with the birth hash + start_date as the key.
   Per FUNCTIONS.md: quote dates/windows exactly; never recompute dasha; do not
   walk all 30 Moon rows unless asked — the table is the reference view. */

import { badge, el, glyph, kv, nextRenderToken, renderTokenIs, todayISO } from "../util.js";
import { birth } from "../state.js";
import { ApiError, loadSection } from "../api.js";
import { attachExplainButton } from "../explain.js";

export const render = async function render(pane) {
  const token = nextRenderToken();

  if (!birth()) {
    if (!renderTokenIs(token)) return;
    pane.replaceChildren(
      el("h2", {}, "Forecast"),
      el("p", { class: "muted" }, "Enter your birth details above and load a chart — then this section fills in."),
    );
    return;
  }

  if (!renderTokenIs(token)) return;
  pane.replaceChildren(
    el("h2", {}, "Forecast"),
    el("p", { class: "pending" }, "Building forecast timeline…"),
  );
  if (!renderTokenIs(token)) return;

  let data;
  try {
    data = await loadSection("forecast", { start_date: todayISO() });
    if (!renderTokenIs(token)) return;
  } catch (err) {
    if (!renderTokenIs(token)) return;
    const message = err instanceof ApiError ? err.message : String(err?.message ?? err);
    pane.replaceChildren(
      el("h2", {}, "Forecast"),
      el("p", { class: "error-card" }, `Could not load forecast: ${message}`),
    );
    return;
  }

  const meta = data.metadata || {};
  const cw = data.critical_windows || {};
  const mt = data.major_transits || {};
  const timeline = data.timeline || [];

  /* Header band */
  const header = el("div", { class: "forecast-header" },
    el("h3", {}, `Forecast · ${meta.total_days || timeline.length} days from ${meta.forecast_start || "—"}`),
    el("p", { class: "muted sub" },
      `Native ${meta.native_dob || "—"} · Lagna ${meta.native_lagna || "—"} · computed ${meta.time || ""}`),
  );

  /* Critical windows as date chips */
  const windowCard = (title, dates, kind) => el("article", { class: "window-card" },
    el("div", { class: "window-head" },
      el("h4", {}, title),
      el("span", { class: "muted tiny" },
        (dates || []).length + " day" + ((dates || []).length === 1 ? "" : "s")),
    ),
    el("div", { class: "chip-row" },
      ...(dates || []).map((d) => badge(d, kind)),
    ),
    (dates || []).length === 0
      ? el("p", { class: "muted tiny" }, "—")
      : null,
  );

  const criticalCard = el("article", { class: "critical-card" },
    el("h3", {}, "Critical windows"),
    el("div", { class: "critical-grid" },
      windowCard("Chandrashtama (emotional volatility)", cw.chandrashtama_dates, "bad"),
      windowCard("Combustion (combust graha)", cw.combustion_dates, "bad"),
      windowCard("Friction (Vipat / Naidhana tara)", cw.friction_dates, "bad"),
      windowCard("Peak execution (Sadhana)", cw.peak_execution_dates, "ok"),
    ),
  );

  /* Major transits */
  const planets = mt.planets || {};
  const transitCard = el("article", { class: "transit-card" },
    el("h3", {}, "Major transits"),
    el("p", { class: "muted tiny mb-2" },
      `As of ${mt.as_of || "—"}`),
    el("div", { class: "transit-row" },
      ...["Jupiter", "Saturn", "Rahu", "Ketu"].map((name) => {
        const p = planets[name];
        if (!p) return null;
        return el("div", { class: "transit-pill" },
          el("div", { class: "muted tiny" }, `${name} ${glyph(p.sign || "")}`),
          el("div", {}, p.sign || "─"),
          el("div", { class: "muted tiny" }, p.is_retrograde ? "Retrograde" : "Direct"),
        );
      }).filter(Boolean),
    ),
    mt.sign_changes && mt.sign_changes.length > 0
      ? el("p", { class: "muted tiny mt-2" },
        "Sign changes: " + mt.sign_changes.map((sc) => `${sc.date} ${sc.planet} ${sc.from_sign}→${sc.to_sign}`).join(" · "))
      : null,
  );

  /* Timeline table */
  const rows = timeline.map((row) => {
    const tm = row.transit_moon || {};
    const risk = (row.risk_flags || []).map((f) => badge(f, "bad"));
    const dashTrans = row.dasha_transition
      ? el("span", { class: "dasha-change" }, "▲ dasha change")
      : "";
    return el("tr", {},
      el("td", { class: "num" }, row.date),
      el("td", { class: "num" }, row.active_dasha || "—"),
      el("td", {}, dashTrans),
      el("td", {}, `${glyph(tm.sign || "")} ${tm.sign || "—"}`),
      el("td", { class: "num" }, `H${tm.house_from_moon ?? "—"}/Moon`),
      el("td", {}, row.is_favorable ? badge("Favorable", "neutral") : badge("—", "neutral")),
      el("td", {}, ...(risk.length ? risk : ["—"])),
      el("td", { class: "muted" }, row.tara_bala || "—"),
    );
  });

  const timelineCard = el("article", { class: "timeline-card" },
    el("h3", {}, "30-day timeline"),
    el("div", { class: "table-wrap" },
      el("table", { class: "data" },
        el("thead", {},
          el("tr", {},
            el("th", { class: "num" }, "Date"),
            el("th", { class: "num" }, "Daśā"),
            el("th", {}, ""),
            el("th", {}, "Transit Moon"),
            el("th", { class: "num" }, "H / ☽"),
            el("th", {}, "Favorable"),
            el("th", {}, "Risk flags"),
            el("th", {}, "Tara Bala"),
          )
        ),
        el("tbody", {}, ...rows),
      )
    ),
  );

  pane.replaceChildren(
    el("h2", {}, "Forecast"),
    header,
    el("div", { class: "forecast-grid" },
      criticalCard, transitCard,
    ),
    timelineCard,
  );

  if (!renderTokenIs(token)) return;
  attachExplainButton(pane, "forecast", data);
};
