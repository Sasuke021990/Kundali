/* Saturn cycles section: Sade Sati + Ashtama Shani + Kantaka Shani. */

import { badge, el, glyph, kv, nextRenderToken, renderTokenIs, todayISO } from "../util.js";
import { birth, chart } from "../state.js";
import { ApiError, loadSection } from "../api.js";
import { attachExplainButton } from "../explain.js";

export async function render(pane) {
  const token = nextRenderToken();
  if (!birth()) {
    if (!renderTokenIs(token)) return;
    pane.replaceChildren(el("h2", {}, "Saturn cycles"), el("p", { class: "muted" }, "Enter your birth details above and load a chart — then this section fills in."));
    return;
  }
  if (!renderTokenIs(token)) return;
  pane.replaceChildren(el("h2", {}, "Saturn cycles"), el("p", { class: "pending" }, "Computing Saturn cycles…"));
  if (!renderTokenIs(token)) return;

  let data;
  try {
    data = await loadSection("saturn-cycles", { as_of_date: todayISO() });
    if (!renderTokenIs(token)) return;
  } catch (err) {
    if (!renderTokenIs(token)) return;
    const msg = err instanceof ApiError ? err.message : String(err?.message ?? err);
    pane.replaceChildren(el("h2", {}, "Saturn cycles"), el("p", { class: "error-card" }, `Could not load saturn cycles: ${msg}`));
    return;
  }

  const ss = data.sade_sati || {};
  const ash = data.ashtama_shani || {};
  const kan = data.kantaka_shani || {};
  const sat = data.saturn || {};

  const sadeCard = el("article", { class: "sade-card" },
    el("h3", {}, "Sade Sati (7.5-year Saturn)"),
    el("div", { class: "badge-row" },
      badge(ss.is_active ? "Active" : "Not active", ss.is_active ? "bad" : "neutral"),
      ss.current_phase ? badge(ss.current_phase, "neutral") : null,
    ),
    kv("Saturn now", `${glyph(sat.sign || "")} ${sat.sign || "—"}`),
    kv("Rising sign (12th)", ss.signs?.rising || "—"),
    kv("Peak sign (1st)", ss.signs?.peak || "—"),
    kv("Setting sign (2nd)", ss.signs?.setting || "—"),
    kv("Next ingress", ss.next_ingress_date || "—"),
    kv("Next cycle start", ss.next_cycle_start || "—"),
    ss.cycle_history && ss.cycle_history.length
      ? el("div", { class: "cycle-history" },
          el("div", { class: "muted tiny" }, "Cycle history"),
          el("div", { class: "table-wrap" },
            el("table", { class: "data" },
              el("thead", {}, el("tr", {},
                el("th", {}, "Phase"), el("th", {}, "Sign"),
                el("th", { class: "num" }, "Start"), el("th", { class: "num" }, "End"))),
              el("tbody", {}, ...ss.cycle_history.map((c) =>
                el("tr", {},
                  el("td", {}, c.phase || "—"),
                  el("td", {}, `${glyph(c.sign||"")} ${c.sign||"—"}`),
                  el("td", { class: "num" }, c.start || "—"),
                  el("td", { class: "num" }, c.end || "—"),
                )
              )),
            ),
          ),
        )
      : null,
  );

  const ashCard = el("article", { class: "ash-card" },
    el("h3", {}, "Ashtama Shani (Saturn in 8th from Moon)"),
    el("div", { class: "badge-row" },
      badge(ash.is_active ? "Active" : "Not active", ash.is_active ? "bad" : "neutral"),
    ),
    kv("Saturn sign", `${glyph(ash.sign || sat.sign || "")} ${ash.sign || sat.sign || "—"}`),
    kv("Next occurrence", ash.next_occurrence || ash.next_ingress_date || "—"),
  );

  const kanCard = el("article", { class: "kan-card" },
    el("h3", {}, "Kantaka Shani (Saturn in 4th)"),
    el("div", { class: "badge-row" },
      badge(kan.is_active ? "Active" : "Not active", kan.is_active ? "bad" : "neutral"),
    ),
    kv("Saturn sign", `${glyph(kan.sign || sat.sign || "")} ${kan.sign || sat.sign || "—"}`),
    kv("From Moon", kan.from_moon ? "yes" : "no"),
    kv("From Lagna", kan.from_lagna ? "yes" : "no"),
    kv("Next occurrence", kan.next_occurrence || kan.next_ingress_date || "—"),
  );

  pane.replaceChildren(
    el("h2", {}, "Saturn cycles"),
    el("div", { class: "saturn-grid2" },
      sadeCard, ashCard, kanCard,
    ),
  );
  if (!renderTokenIs(token)) return;
  attachExplainButton(pane, "saturn-cycles", data);
}
