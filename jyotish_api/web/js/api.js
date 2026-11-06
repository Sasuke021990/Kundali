/* HTTP wrapper over the 8 astrology APIs (same origin, served by :8741).
   Thin: no retries, no substitution — errors surface to the UI verbatim. */

import { birth, birthKey, chart } from "./state.js";

export const ENDPOINTS = {
  kundli: "/kundli/chart",
  timing: "/timing/telemetry",
  forecast: "/forecast/window",
  compatibility: "/compatibility/match",
  ashtakavarga: "/ashtakavarga/bindus",
  "saturn-cycles": "/saturn-cycles/track",
  panchanga: "/panchanga/day",
  navamsha: "/navamsha/chart",
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function post(path, body) {
  let response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw new ApiError(0, "Cannot reach the server. Is the API running on port 8741?");
  }

  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const data = await response.json();
      const detail = data?.detail;
      if (typeof detail === "string") {
        message = detail;
      } else if (Array.isArray(detail)) {
        // FastAPI 422 validation errors are an array of {loc, msg, type}.
        message = detail
          .map((d) => (Array.isArray(d.loc) ? `${d.loc.join(".")}: ${d.msg}` : String(d?.msg ?? JSON.stringify(d))))
          .join(" · ");
      } else if (detail && typeof detail === "object") {
        message = JSON.stringify(detail);
      }
    } catch { /* keep default */ }
    throw new ApiError(response.status, message);
  }

  return response.json();
}

export function postSection(section, body) {
  return post(ENDPOINTS[section], body);
}

/* Lazy per-section fetch with a sessionStorage cache. The cache embeds the
   birth hash and the exact extra body, so a new birth input or a changed
   section control invalidates the cache implicitly — no manual invalidation
   logic anywhere else. */
export async function loadSection(section, extra = {}) {
  const cached = readCacheEntry(section);
  const birthHash = birthKey(birth() ?? {});
  const extraHash = JSON.stringify(extra);

  if (cached && cached.birthHash === birthHash && cached.extraHash === extraHash) {
    return cached.data;
  }

  const body = { natal_chart: chart(), ...extra };
  const data = await postSection(section, body);
  writeCacheEntry(section, { birthHash, extraHash, data });
  return data;
}

function writeCacheEntry(section, entry) {
  try {
    sessionStorage.setItem(`jy_sec:${section}`, JSON.stringify(entry));
  } catch { /* quota or private mode: caching is best-effort */ }
}

function readCacheEntry(section) {
  try {
    const raw = sessionStorage.getItem(`jy_sec:${section}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
