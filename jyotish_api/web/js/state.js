/* Session state: birth inputs + per-API responses, sessionStorage only.
   Birth data dies with the tab; nothing is persisted server-side. */

const PREFIX = "jy_";
const listeners = new Map();

export function get(key) {
  const raw = sessionStorage.getItem(PREFIX + key);
  return raw ? JSON.parse(raw) : null;
}

export function set(key, value) {
  sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  emit(key, value);
}

export function clear(prefixMatch = "") {
  for (const k of Object.keys(sessionStorage)) {
    if (k.startsWith(PREFIX) && k.includes(prefixMatch)) sessionStorage.removeItem(k);
  }
}

export function on(key, fn) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key).add(fn);
}

function emit(key, value) {
  (listeners.get(key) ?? new Set()).forEach((fn) => fn(value));
}

/* Stable hash of the birth inputs: cache key for the chart + section data. */
export function birthKey(birth) {
  return `${birth.dob}|${birth.tob}|${birth.location}`;
}

export function birth() { return get("birth"); }
export function chart() { return get("chart"); }
