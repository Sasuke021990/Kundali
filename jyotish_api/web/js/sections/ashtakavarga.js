/* Ashtakavarga section: SAV grid + per-planet BAV + potency legend. */

import { badge, el, glyph, nextRenderToken, renderTokenIs, todayISO } from "../util.js";
import { birth, chart } from "../state.js";
import { ApiError, loadSection } from "../api.js";
import { attachExplainButton } from "../explain.js";

const SIGNS = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];

function potencyColor(b) {
  if (b >= 32) return "var(--ok)";
  if (b >= 25) return "var(--accent)";
  if (b >= 18) return "var(--muted)";
  return "var(--bad)";
}

export async function render(pane) {
  const token = nextRenderToken();
  if (!birth()) {
    if (!renderTokenIs(token)) return;
    pane.replaceChildren(el("h2", {}, "Ashtakavarga"), el("p", { class: "muted" }, "Enter your birth details above and load a chart — then this section fills in."));
    return;
  }
  if (!renderTokenIs(token)) return;
  pane.replaceChildren(el("h2", {}, "Ashtakavarga"), el("p", { class: "pending" }, "Computing Ashtakavarga…"));
  if (!renderTokenIs(token)) return;

  let data;
  try {
    data = await loadSection("ashtakavarga", {});
    if (!renderTokenIs(token)) return;
  } catch (err) {
    if (!renderTokenIs(token)) return;
    const msg = err instanceof ApiError ? err.message : String(err?.message ?? err);
    pane.replaceChildren(el("h2", {}, "Ashtakavarga"), el("p", { class: "error-card" }, `Could not load ashtakavarga: ${msg}`));
    return;
  }

  const sav = data.sarvashtakavarga || {};
  const bav = data.bhinnashtakavarga || {};
  const total = data.total_bindus ?? "—";
  const bench = data.benchmark ?? "—";

  /* SAV grid */
  const savCells = SIGNS.map((sign) => {
    const b = sav[sign] ?? 0;
    const color = potencyColor(b);
    return el("div", { class: "sav-cell", style: `border-color:${color}` },
      el("div", { class: "sav-glyph" }, glyph(sign)),
      el("div", { class: "sav-sign" }, sign),
      el("div", { class: "sav-num", style: `color:${color}` }, String(b)),
    );
  });

  const savCard = el("article", { class: "sav-card" },
    el("h3", {}, "Sarvāṣṭakavarga (SAV)"),
    el("p", { class: "muted tiny" },
      `Total bindus: ${total} · benchmark ${bench}. 32+ protects a transit; 24 or less is weak.`),
    el("div", { class: "sav-grid" }, ...savCells),
  );

  /* BAV table */
  const planets = Object.keys(bav);
  const bavRows = planets.map((p) => {
    const row = bav[p] || {};
    return el("tr", {},
      el("td", {}, p),
      ...SIGNS.map((s) => {
        const b = row[s] ?? 0;
        const color = potencyColor(b);
        return el("td", { class: "num", style: `color:${color}` }, String(b));
      }),
    );
  });
  const bavCard = el("article", { class: "bav-card" },
    el("h3", {}, "Bhinnaṣṭakavarga (BAV)"),
    el("p", { class: "muted tiny" }, "Bindus per planet per sign."),
    el("div", { class: "table-wrap bav-table" },
      el("table", { class: "data" },
        el("thead", {}, el("tr", {},
          el("th", {}, "Graha"),
          ...SIGNS.map((s) => el("th", { class: "center" }, glyph(s))),
        )),
        el("tbody", {}, ...bavRows),
      ),
    ),
  );

  pane.replaceChildren(
    el("h2", {}, "Ashtakavarga"),
    el("div", { class: "ash-grid" },
      savCard, bavCard,
    ),
  );
  if (!renderTokenIs(token)) return;
  attachExplainButton(pane, "ashtakavarga", data);
}
