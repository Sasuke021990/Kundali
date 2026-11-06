/* Kundli section: North-Indian SVG wheel + graha cards. Built in Phase 4.
   Phase 3: shows the chart the birth form already computed and cached —
   /kundli/chart takes a required BirthBody (dob/tob/location), so it is not
   re-probed here; this render is synchronous off the session cache.

   Wheel geometry: outer square + both diagonals + diamond joining the side
   midpoints. The diagonals cross the diamond edges exactly at their
   midpoints, so the planar subdivision yields exactly 12 clean cells — the
   canonical North-Indian bhava layout.

   House numbering follows the classic drawing: 1st at top centre, then
   anticlockwise (2nd top-left … 12th top-right), matching the reference.
   Each cell gets a peach fill + orange border; labels read "1st House"…
*/

import { el, glyph, nextRenderToken, renderTokenIs } from "../util.js";
import { birth, chart } from "../state.js";
import { attachExplainButton } from "../explain.js";

const PLANET_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

function ordinal(n) {
  const s = String(n);
  if (s === "1") return "1st";
  if (s === "2") return "2nd";
  if (s === "3") return "3rd";
  return s + "th";
}

/* True North-Indian cell geometry: the centre diamond split by both diagonals
   (4 cells) plus each corner triangle split by its diagonal (8 cells) = 12
   convex cells. Every label and planet dot is anchored to its cell's centroid
   and then clamped to the cell's extent, so nothing can cross a border. */
const CELL_FILLS = {
  1: [{ x: 0.25, y: 0.25 }, { x: 0.5, y: 0 }, { x: 0.75, y: 0.25 }],
  2: [{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 0.25, y: 0.25 }],
  3: [{ x: 0, y: 0 }, { x: 0, y: 0.5 }, { x: 0.25, y: 0.25 }],
  4: [{ x: 0, y: 0.5 }, { x: 0.25, y: 0.25 }, { x: 0.25, y: 0.75 }],
  5: [{ x: 0, y: 0.5 }, { x: 0, y: 1 }, { x: 0.25, y: 0.75 }],
  6: [{ x: 0, y: 1 }, { x: 0.5, y: 1 }, { x: 0.25, y: 0.75 }],
  7: [{ x: 0.25, y: 0.75 }, { x: 0.5, y: 1 }, { x: 0.75, y: 0.75 }],
  8: [{ x: 0.5, y: 1 }, { x: 1, y: 1 }, { x: 0.75, y: 0.75 }],
  9: [{ x: 1, y: 0.5 }, { x: 1, y: 1 }, { x: 0.75, y: 0.75 }],
  10: [{ x: 0.75, y: 0.25 }, { x: 1, y: 0.5 }, { x: 0.75, y: 0.75 }],
  11: [{ x: 1, y: 0 }, { x: 1, y: 0.5 }, { x: 0.75, y: 0.25 }],
  12: [{ x: 0.5, y: 0 }, { x: 1, y: 0 }, { x: 0.75, y: 0.25 }],
};

function centroid(poly) {
  const n = poly.length;
  return {
    x: poly.reduce((a, p) => a + p.x, 0) / n,
    y: poly.reduce((a, p) => a + p.y, 0) / n,
  };
}

/* Horizontal extent of a convex polygon at height y, in cell units. */
function xAt(poly, y) {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const x1 = a.x;
    const y1 = a.y;
    const x2 = b.x;
    const y2 = b.y;
    if (y1 === y2) {
      if (Math.abs(y - y1) < 1e-9) { lo = Math.min(lo, x1, x2); hi = Math.max(hi, x1, x2); }
      continue;
    }
    if ((y1 <= y && y2 >= y) || (y2 <= y && y1 >= y)) {
      const x = x1 + ((y - y1) / (y2 - y1)) * (x2 - x1);
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
  }
  return lo <= hi ? [lo, hi] : null;
}

/* Centre x for a run of `width` px at height y, kept strictly inside the cell.
   The inset clears the 3px grid stroke (half-width 1.5px) plus 1.5px of air, so
   a label clamped to a cell edge never sits on the line itself. */
const CLAMP_INSET = 3;

function clampX(poly, y, width, S) {
  const range = xAt(poly, y);
  const mid = centroid(poly).x * S;
  if (!range) return mid;
  const half = width / 2 + CLAMP_INSET;
  const min = range[0] * S + half;
  const max = range[1] * S - half;
  return min > max ? ((range[0] + range[1]) / 2) * S : Math.min(Math.max(mid, min), max);
}

export function render(pane) {
  const token = nextRenderToken();
  const data = chart();

  if (!birth() || !data) {
    if (!renderTokenIs(token)) return;
    pane.replaceChildren(
      el("h2", {}, "Kundli"),
      el("p", { class: "muted" }, "Enter your birth details above and load a chart — then this section fills in."),
    );
    return;
  }

  if (!renderTokenIs(token)) return;

  const planets = data.planets || {};
  const houses = data.houses || {};
  const lagna = data.lagna || {};

  const wheel = 440;
  const pad = 44;
  const s = wheel;

  const corner = (x, y) => ({ x: x * s, y: y * s });
  const TL = corner(0, 0), TR = corner(1, 0), BR = corner(1, 1), BL = corner(0, 1);
  const T = corner(0.5, 0), R = corner(1, 0.5), B = corner(0.5, 1), L = corner(0, 0.5);
  const O = corner(0.5, 0.5);

  const svg = el(
    "svg",
    {
      class: "wheel",
      width: wheel + pad * 2,
      height: wheel + pad * 2,
      viewBox: `0 0 ${wheel + pad * 2} ${wheel + pad * 2}`,
      "aria-label": "North-Indian birth chart wheel",
    },
    el("g", { transform: `translate(${pad},${pad})` },
      ...Object.entries(CELL_FILLS).map(([house, poly]) =>
        el("polygon", {
          class: "cell",
          points: poly.map((p) => `${p.x * s},${p.y * s}`).join(" "),
        })
      ),
      el("polyline", {
        class: "grid-line",
        points: `${TL.x},${TL.y} ${TR.x},${TR.y} ${BR.x},${BR.y} ${BL.x},${BL.y} ${TL.x},${TL.y}`,
      }),
      el("polyline", {
        class: "grid-line",
        points: `${T.x},${T.y} ${R.x},${R.y} ${B.x},${B.y} ${L.x},${L.y} ${T.x},${T.y}`,
      }),
      el("line", { class: "grid-line", x1: TL.x, y1: TL.y, x2: BR.x, y2: BR.y }),
      el("line", { class: "grid-line", x1: TR.x, y1: TR.y, x2: BL.x, y2: BL.y }),
    )
  );

  const g = svg.children[0];

  /* Vertical stack inside a cell: house label, sign glyph, then planet dots
     laid out horizontally (a vertical stack overflows the shorter cells). */
  const LABEL_FS = 13;
  const GLYPH_FS = 13;
  const DOT_R = 5.5;
  const DOT_GAP = 15;
  const STACK_GAP = 5;

  for (const house of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const cell = CELL_FILLS[house];
    const h = houses[String(house)];
    const sign = h ? h.sign : "—";
    const pnames = (h && h.planets) || [];

    const ys = cell.map((p) => p.y * s);
    const cellTop = Math.min(...ys);
    const cellBottom = Math.max(...ys);
    const midY = centroid(cell).y * s;

    const labelText = `${ordinal(house)} House`;    const lineH = Math.max(LABEL_FS, GLYPH_FS);
    const blockH = lineH + STACK_GAP + lineH + (pnames.length ? STACK_GAP + DOT_R * 2 : 0);
    // Centre the block on the cell's vertical middle, then clamp inside it.
    let y = midY - blockH / 2 + lineH;
    y = Math.max(y, cellTop + lineH + CLAMP_INSET);
    y = Math.min(y, cellBottom - blockH + lineH - CLAMP_INSET);

    const labelY = y;
    const glyphY = labelY + STACK_GAP + lineH;
    const dotY = pnames.length ? glyphY + STACK_GAP + DOT_R : 0;

    const labelX = centroid(cell).x * s; // refined by positionWheel() once rendered
    const glyphX = centroid(cell).x * s;

    g.append(
      el("text", {
        x: labelX, y: labelY,
        "text-anchor": "middle",
        "font-size": LABEL_FS,
        "font-weight": 800,
        class: "house-label",
        "data-cell": house,
        "data-role": "label",
      }, labelText),
      el("text", {
        x: glyphX, y: glyphY,
        "text-anchor": "middle",
        "font-size": GLYPH_FS,
        class: "sign-glyph",
        "data-cell": house,
        "data-role": "glyph",
      }, glyph(sign)),
    );

    if (pnames.length) {
      // Dots as one horizontal row, re-centred if the row is wider than the cell.
      const rowW = (pnames.length - 1) * DOT_GAP;
      const rowX = clampX(cell, dotY / s, rowW + DOT_R * 2, s);
      const startX = rowX - rowW / 2;
      pnames.forEach((pname, i) => {
        const p = planets[pname];
        const deg = p && p.degree_in_sign != null ? Number(p.degree_in_sign).toFixed(1) : "—";
        g.append(el("circle", {
          class: "planet-dot",
          cx: startX + i * DOT_GAP,
          cy: dotY,
          r: DOT_R,
          "data-cell": house,
          title: `${pname} · ${sign} · ${deg}° · house ${house}`,
        }));
      });
    }
  }

  g.append(
    el("circle", { class: "lagna-disc", cx: O.x, cy: O.y, r: 26 }),
    el("text", {
      x: O.x, y: O.y + 5,
      "text-anchor": "middle",
      "font-size": 20,
      class: "lagna-text",
      "font-weight": 800,
    }, "Lagna")
  );

  const cards = PLANET_ORDER.map((pname) => {
    const p = planets[pname];
    if (!p) return null;
    const house = p.house != null ? p.house : "—";
    return el("article", { class: "graha-card" },
      el("h3", {}, `${pname} ${glyph(p.sign || "")}`),
      el("p", { class: "muted" },
        `${p.sign || "—"} · house ${house} · ${Number(p.degree_in_sign ?? 0).toFixed(2)}°`
      ),
      el("p", { class: "dignity" }, `Dignity: ${p.dignity || "—"}`),
      el("p", { class: "muted sub" },
        `Nakshatra ${p.nakshatra || "—"}, pada ${p.pada ?? "—"}${p.is_retrograde ? " · retrograde" : ""}${p.is_combust ? " · combust" : ""}`
      ),
    );
  }).filter(Boolean);

  pane.replaceChildren(
    el("h2", {}, "Kundli"),
    el("div", { class: "kundli-wrap" },
      el("div", { class: "wheel-box" }, svg),
      el("div", { class: "graha-grid" },
        el("h3", {}, "Grahas"),
        ...cards
      ),
    ),
    el("div", { class: "kundli-meta" },
      el("p", { class: "muted" },
        `Lagna ${lagna.sign || "—"} (${lagna.ruling_planet || "—"}) · ${lagna.nakshatra || "—"} pada ${lagna.pada ?? "—"} · ${Number(lagna.degree_in_sign ?? 0).toFixed(2)}°`
      ),
      el("p", { class: "muted sub" },
        `${birth().dob} ${birth().tob} · ${birth().location} · Lahiri ayanamsa`
      ),
    ),
  );

  if (!renderTokenIs(token)) return;
  positionWheel(svg, s);
  attachExplainButton(pane, "kundli", data);
}

/* Second pass, run once the SVG is in the document: re-clamp every cell label
   and sign glyph using its measured pixel width instead of an estimate, so long
   labels ("10th House") cannot cross a cell border. Corner cells are triangles,
   so a wide label can still crowd the slanted edges after clamping; the label
   shrinks until every bbox corner clears the cell edge by CLAMP_INSET. */
const LABEL_FS_MIN = 10;

/* Shortest distance from a point to the polygon boundary, in cell units. */
function distToEdge(px, py, poly) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy)));
  }
  return best;
}

function cornersOf(node) {
  const b = node.getBBox();
  return [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]];
}

function positionWheel(svg, s) {
  const byCell = new Map();
  for (const node of svg.querySelectorAll("[data-cell]")) {
    const key = node.getAttribute("data-cell");
    if (!byCell.has(key)) byCell.set(key, []);
    byCell.get(key).push(node);
  }
  for (const [key, nodes] of byCell) {
    const cell = CELL_FILLS[key];
    if (!cell) continue;
    for (const node of nodes) {
      if (node.tagName !== "text") continue;
      const yMid = (Number(node.getAttribute("y")) - node.getBBox().height * 0.72) / s;
      for (let step = 0; step < 6; step++) {
        node.setAttribute("x", clampX(cell, yMid, node.getBBox().width, s));
        const clear = Math.min(
          ...cornersOf(node).map(([x, y]) => distToEdge(x / s, y / s, cell) * s),
        );
        if (clear >= CLAMP_INSET) break;
        const size = Number(node.getAttribute("font-size"));
        if (size <= LABEL_FS_MIN) break;
        node.setAttribute("font-size", Math.max(LABEL_FS_MIN, size - 1));
      }
      node.setAttribute("x", clampX(cell, yMid, node.getBBox().width, s));
    }
  }
}
