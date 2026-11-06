/* Shared birth-form component. One BirthBody shape (dob/tob/location) feeds
   the Kundli call; every other section reuses the cached chart by default. */

import { el } from "../util.js";
import { birth, chart, clear, on, set } from "../state.js";
import { postSection } from "../api.js";

let submitButton = null;
let chip = null;

export function render(container) {
  const current = birth() ?? { dob: "", tob: "", location: "" };

  const dob = el("input", { type: "date", required: "required" });
  const tob = el("input", { type: "time", required: "required" });
  const location = el("input", {
    type: "text",
    required: "required",
    placeholder: "Hubli, Karnataka",
  });
  submitButton = el("button", { type: "submit", onclick: (ev) => submit(ev) }, "Calculate chart");
  chip = el("span", { class: "chart-chip" });

  const form = el(
    "form",
    { class: "birth-form" },
    el("label", {}, "Birth date", dob),
    el("label", {}, "Birth time", tob),
    el("label", {}, "Birth place", location),
    submitButton,
    chip,
  );
  form.addEventListener("submit", (e) => e.preventDefault());
  container.append(form);

  // Reload behavior: restore inputs from session state if a chart exists.
  dob.value = current.dob;
  tob.value = current.tob;
  location.value = current.location;
  updateChip();
  on("chart", updateChip);
}

export function values() {
  const form = document.querySelector(".birth-form") ?? document;
  const [dob, tob, location] = form.querySelectorAll("input");
  return { dob: dob.value, tob: tob.value, location: location.value };
}

async function submit(evObject) {
  evObject.preventDefault();
  const input = values();
  if (!input.dob || !input.tob || !input.location.trim()) return; // HTML5 required covers UI

  submitButton.disabled = true;
  try {
    set("birth", input);
    const data = await postSection("kundli", {
      dob: input.dob,
      tob: input.tob,
      location: input.location.trim(),
    });
    set("chart", data);
    clear("sec:"); // section caches embed the old birth hash — drop them now
  } catch (err) {
    chip.replaceChildren(el("span", { class: "error-card" }, String(err.message || err)));
  } finally {
    submitButton.disabled = false;
  }
}

function updateChip() {
  if (!chip) return;
  const existing = chart();
  if (!existing) {
    chip.textContent = "Load a birth chart to unlock the sections below.";
  } else {
    const meta = existing.metadata ?? existing;
    chip.textContent = `Chart loaded — ${meta.dob ?? ""} ${meta.tob ?? ""} ${meta.location ?? ""}`.trim();
  }
}
