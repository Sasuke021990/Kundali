/* Panchanga section: daily panchanga for one civil date + place. */

import { badge, el, kv, nextRenderToken, renderTokenIs, todayISO } from "../util.js";
import { birth } from "../state.js";
import { ApiError, postSection } from "../api.js";
import { attachExplainButton } from "../explain.js";

function fmtTime(iso) { return iso ? String(iso).slice(11, 16) : "—"; }

export async function render(pane) {
  const token = nextRenderToken();
  const place = (birth() && birth().location) ? birth().location : "Hubli, Karnataka";
  const date = todayISO();

  if (!renderTokenIs(token)) return;
  pane.replaceChildren(el("h2", {}, "Panchanga"), el("p", { class: "pending" }, "Computing panchanga…"));
  if (!renderTokenIs(token)) return;

  let data;
  try {
    data = await postSection("panchanga", { date, at_time: "09:00", location: place });
    if (!renderTokenIs(token)) return;
  } catch (err) {
    if (!renderTokenIs(token)) return;
    const msg = err instanceof ApiError ? err.message : String(err?.message ?? err);
    pane.replaceChildren(el("h2", {}, "Panchanga"), el("p", { class: "error-card" }, `Could not load panchanga: ${msg}`));
    return;
  }

  const dp = data.daily_panchanga || {};
  const sd = dp.solar_day || {};
  const attrs = dp.attributes || {};
  const wins = dp.inauspicious_windows || {};
  const inst = dp.instant || {};

  const attrCard = el("article", { class: "attr-card" },
    el("h3", {}, "Attributes"),
    kv("Tithi", attrs.tithi?.name || "—"),
    kv("Nakshatra", attrs.nakshatra?.name || "—"),
    kv("Yoga", attrs.yoga?.name || "—"),
    kv("Karana", attrs.karana?.name || "—"),
    kv("Day lord", sd.day_lord || "—"),
  );

  const solarCard = el("article", { class: "solar-card" },
    el("h3", {}, "Solar day"),
    kv("Sunrise", fmtTime(sd.sunrise)),
    kv("Sunset", fmtTime(sd.sunset)),
    kv("Place", data.place?.name || place),
  );

  const windowsCard = el("article", { class: "windows-card" },
    el("h3", {}, "Inauspicious windows"),
    el("div", { class: "stack" },
      kv("Rahu Kaalam", `${fmtTime(wins.rahu_kaalam?.start)} – ${fmtTime(wins.rahu_kaalam?.end)}`),
      kv("Yamaganda", `${fmtTime(wins.yamaganda?.start)} – ${fmtTime(wins.yamaganda?.end)}`),
      kv("Gulika Kaalam", `${fmtTime(wins.gulika_kaalam?.start)} – ${fmtTime(wins.gulika_kaalam?.end)}`),
    ),
  );

  const instantCard = el("article", { class: "instant-card" },
    el("h3", {}, "At 09:00"),
    kv("Active window", inst.daytime_kaalam_active || "—"),
    kv("Favorable for action", inst.is_favorable_for_action ? "yes" : "no"),
    badge(inst.is_favorable_for_action ? "Favorable" : "Not favorable",
      inst.is_favorable_for_action ? "neutral" : "bad"),
  );

  pane.replaceChildren(
    el("h2", {}, "Panchanga"),
    el("p", { class: "muted sub" }, `For ${date} · ${place}`),
    el("div", { class: "panch-grid" },
      attrCard, solarCard, windowsCard, instantCard,
    ),
  );
  if (!renderTokenIs(token)) return;
  attachExplainButton(pane, "panchanga", data);
}
