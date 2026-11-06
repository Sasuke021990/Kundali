/* Navamsha (D9) section. */

import { badge, el, glyph, kv, nextRenderToken, renderTokenIs } from "../util.js";
import { birth, chart } from "../state.js";
import { ApiError, loadSection } from "../api.js";
import { attachExplainButton } from "../explain.js";

const PLANET_ORDER = ["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"];

export async function render(pane) {
  const token = nextRenderToken();
  if (!birth()) {
    if (!renderTokenIs(token)) return;
    pane.replaceChildren(el("h2", {}, "Navamsha"), el("p", { class: "muted" }, "Enter your birth details above and load a chart — then this section fills in."));
    return;
  }
  if (!renderTokenIs(token)) return;
  pane.replaceChildren(el("h2", {}, "Navamsha"), el("p", { class: "pending" }, "Computing Navamsha (D9)…"));
  if (!renderTokenIs(token)) return;

  let data;
  try {
    data = await loadSection("navamsha", {});
    if (!renderTokenIs(token)) return;
  } catch (err) {
    if (!renderTokenIs(token)) return;
    const msg = err instanceof ApiError ? err.message : String(err?.message ?? err);
    pane.replaceChildren(el("h2", {}, "Navamsha"), el("p", { class: "error-card" }, `Could not load navamsha: ${msg}`));
    return;
  }

  const planets = data.planets || {};
  const lagna = data.lagna || {};

  const lagnaCard = el("article", { class: "nav-lagna" },
    el("h3", {}, "D9 Lagna"),
    kv("D1 sign", `${glyph(lagna.d1_sign||"")} ${lagna.d1_sign||"—"}`),
    kv("D9 sign", `${glyph(lagna.d9_sign||"")} ${lagna.d9_sign||"—"}`),
    kv("Navamsha part", lagna.navamsha_part ?? "—"),
    el("div", { class: "badge-row" },
      lagna.is_vargottama ? badge("Vargottama", "ok") : null,
      lagna.is_pushkara_navamsha ? badge("Pushkara", "ok") : null,
    ),
  );

  const rows = PLANET_ORDER.map((name) => {
    const p = planets[name];
    if (!p) return null;
    const flags = [
      p.is_vargottama ? badge("V", "ok") : null,
      p.is_pushkara_navamsha ? badge("P", "ok") : null,
    ].filter(Boolean);
    return el("tr", {},
      el("td", {}, name),
      el("td", {}, `${glyph(p.d1_sign||"")} ${p.d1_sign||"—"}`),
      el("td", {}, `${glyph(p.d9_sign||"")} ${p.d9_sign||"—"}`),
      el("td", {}, p.d9_dignity || "—"),
      el("td", { class: "num" }, p.navamsha_part ?? "—"),
      el("td", {}, flags.length
        ? el("div", { class: "badge-row" }, ...flags)
        : "—"),
    );
  }).filter(Boolean);

  const tableCard = el("article", { class: "nav-table" },
    el("h3", {}, "Graha D1 → D9"),
    el("div", { class: "table-wrap" },
      el("table", { class: "data" },
        el("thead", {}, el("tr", {},
          el("th", {}, "Graha"), el("th", {}, "D1"), el("th", {}, "D9"),
          el("th", {}, "Dignity"), el("th", { class: "num" }, "Part"), el("th", {}, "Flags"),
        )),
        el("tbody", {}, ...rows),
      ),
    ),
    el("p", { class: "muted tiny mt-2" },
      "V = Vargottama (same sign in D1 and D9). P = Pushkara Navamsha."),
  );

  pane.replaceChildren(
    el("h2", {}, "Navamsha"),
    el("div", { class: "nav-grid" },
      lagnaCard, tableCard,
    ),
  );
  if (!renderTokenIs(token)) return;
  attachExplainButton(pane, "navamsha", data);
}
