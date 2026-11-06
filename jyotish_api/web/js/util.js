/* Small DOM + formatting helpers and the section registry. */

/* SVG tags must be built in the SVG namespace, or the browser treats them as
   unknown HTML elements and renders their text content inline. */
const SVG_NS = "http://www.w3.org/2000/svg";
const SVG_TAGS = new Set([
  "svg", "g", "polygon", "polyline", "line", "circle", "rect", "path",
  "text", "tspan", "title", "defs", "use",
]);

export function el(tag, attrs = {}, ...children) {
  const node = SVG_TAGS.has(tag)
    ? document.createElementNS(SVG_NS, tag)
    : document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) continue;
    if (key === "class") node.setAttribute("class", value);
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.append(child);
  }
  return node;
}

/* Shared status pill. One definition so every section styles it identically. */
export function badge(text, kind = "neutral") {
  return el("span", { class: `badge badge-${kind}` }, text);
}

/* Zodiac glyphs. U+FE0E (VARIATION SELECTOR-15) forces text presentation —
   without it some platforms render these as full-colour emoji boxes. */
const SIGN_GLYPH = {
  Aries: "♈", Taurus: "♉", Gemini: "♊", Cancer: "♋",
  Leo: "♌", Virgo: "♍", Libra: "♎", Scorpio: "♏",
  Sagittarius: "♐", Capricorn: "♑", Aquarius: "♒", Pisces: "♓",
};
const TEXT_VARIANT = "\uFE0E";

export function glyph(sign) {
  return SIGN_GLYPH[sign] ? SIGN_GLYPH[sign] + TEXT_VARIANT : "";
}

/* Shared label/value row: key left, value right, value wraps instead of
   pushing out of the card. */
export function kv(label, value) {
  return el(
    "div",
    { class: "kv" },
    el("span", { class: "kv-key" }, label + ":"),
    el("span", { class: "kv-val" }, value),
  );
}

export function fmt(text) {
  return String(text ?? "").trim();
}

/* Hash-route names → labels. Order is the tab-strip order. */
export const SECTIONS = [
  ["kundli", "Kundli chart"],
  ["timing", "Timing"],
  ["forecast", "Forecast"],
  ["compatibility", "Compatibility"],
  ["ashtakavarga", "Ashtakavarga"],
  ["saturn-cycles", "Saturn cycles"],
  ["panchanga", "Panchanga"],
  ["navamsha", "Navamsha"],
];

export function currentSection() {
  const name = (location.hash || "#/kundli").replace(/^#\//, "");
  return SECTIONS.some(([id]) => id === name) ? name : "kundli";
}

export function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* Render tokens: sections fetch data async, so each navigation bumps the token;
   an in-flight section response checks it before touching the pane. */
let renderToken = 0;
export function nextRenderToken() { return ++renderToken; }
export function renderTokenIs(tok) { return tok === renderToken; }
