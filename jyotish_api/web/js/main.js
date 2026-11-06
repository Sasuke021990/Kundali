/* Entry point: tab strip, hash routing, boot. Section renderers are added per
   section in Phase 4; this file is the only bootstrapping code. */

import { SECTIONS, currentSection } from "./util.js";
import { on } from "./state.js";
import { checkStatus } from "./ai.js";
import { render as renderBirthForm } from "./form/birth.js";
import { render as renderKundli } from "./sections/kundli.js";
import { render as renderTiming } from "./sections/timing.js";
import { render as renderForecast } from "./sections/forecast.js";
import { render as renderCompat } from "./sections/compat.js";
import { render as renderAshtakavarga } from "./sections/ashtakavarga.js";
import { render as renderSaturn } from "./sections/saturn.js";
import { render as renderPanchanga } from "./sections/panchanga.js";
import { render as renderNavamsha } from "./sections/navamsha.js";

const pane = document.getElementById("section-pane");

/* Per-section renderer: render(pane). Registered by section id. */
const RENDERERS = {
  kundli: renderKundli,
  timing: renderTiming,
  forecast: renderForecast,
  compatibility: renderCompat,
  ashtakavarga: renderAshtakavarga,
  "saturn-cycles": renderSaturn,
  panchanga: renderPanchanga,
  navamsha: renderNavamsha,
};

function buildTabs() {
  const strip = document.getElementById("tabstrip");
  const active = currentSection();
  strip.replaceChildren(
    ...SECTIONS.map(([id, label]) => {
      const href = `#/${id}`;
      const is_active = id === active;
      const tab = Object.assign(document.createElement("a"), {
        href,
        className: `tab${is_active ? " active" : ""}`,
        textContent: label,
      });
      // Screen readers announce which tab is current.
      if (is_active) tab.setAttribute("aria-current", "page");
      return tab;
    }),
  );
}

function route(eObject) {
  if (eObject) eObject.preventDefault(); // module-level fallback
  const name = currentSection();

  // Re-highlight tabs on hash change.
  for (const tab of document.querySelectorAll("#tabstrip .tab")) {
    const on = tab.getAttribute("href") === `#/${name}`;
    tab.classList.toggle("active", on);
    if (on) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }

  const renderer = RENDERERS[name];
  if (renderer) renderer(pane);
}

function boot() {
  buildTabs();
  renderBirthForm(document.getElementById("birth-form-panel"));
  window.addEventListener("hashchange", route);
  // A new chart invalidates section data (birth.js clears the jy_sec:* cache),
  // so whatever the user is looking at re-renders against the new birth.
  on("chart", () => route());
  route();
  checkStatus(); // arms/disarms Explain buttons against the /ai proxy
}

boot();
