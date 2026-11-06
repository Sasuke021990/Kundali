/* Shared "Explain this section" wiring. Each section calls attachExplainButton
   with its section id and the data it just rendered; the button streams the
   AI summary into the #explain-area aside. A Stop button aborts the stream. */

import { el } from "./util.js";
import { checkStatus, explainSection, stop } from "./ai.js";

const area = () => document.getElementById("explain-area");

export function attachExplainButton(pane, section, data) {
  const btn = el("button", { class: "explain-btn", type: "button" }, "Explain this section");
  const stopBtn = el("button", { class: "explain-btn explain-stop", type: "button", hidden: "" }, "Stop");
  const status = el("span", { class: "explain-status muted", "aria-live": "polite" }, "");
  const row = el("div", { class: "explain-row" }, btn, stopBtn, status);

  btn.addEventListener("click", async () => {
    const a = area();
    if (!a) return;
    const available = await checkStatus();
    if (!available) {
      btn.disabled = true;
      status.textContent = "(AI sidecar offline)";
      return;
    }
    a.replaceChildren(el("pre", {}, ""));
    const pre = a.querySelector("pre");
    btn.disabled = true;
    stopBtn.disabled = false;
    stopBtn.hidden = false;
    status.textContent = "Streaming…";
    try {
      await explainSection(section, data, null, (frame) => {
        if (frame && typeof frame.token === "string") {
          pre.textContent += frame.token;
        } else if (frame && frame.error) {
          pre.textContent = `Error: ${frame.error}`;
        }
      });
      status.textContent = "Done.";
    } catch (err) {
      if (err?.name === "AbortError") {
        status.textContent = "Stopped.";
      } else {
        pre.textContent = `Error: ${err?.message ?? err}`;
        status.textContent = "Failed.";
      }
    } finally {
      btn.disabled = false;
      stopBtn.hidden = true;
    }
  });

  stopBtn.addEventListener("click", () => {
    stopBtn.disabled = true;
    status.textContent = "Stopping…";
    stop();
  });

  pane.append(row);
  return btn;
}
