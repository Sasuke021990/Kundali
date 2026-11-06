/* "Explain this section" client — SSE stream over the same-origin /ai proxy.
   The proxy (Phase 5) forwards to the AI sidecar on :8750; the browser never
   talks to the sidecar directly. */

let aiAvailable = false;
let controller = null;

export async function checkStatus() {
  try {
    const response = await fetch("/ai/status");
    /* A 503 means the proxy cannot reach the sidecar (see main.py). */
    if (!response.ok) {
      aiAvailable = false;
      return aiAvailable;
    }
    const data = await response.json();
    /* The sidecar reports ok:false until the model lazy-loads on the first
       Explain request, so availability means "the sidecar answered and has no
       recorded load error" — requiring ok:true would deadlock a cold start. */
    aiAvailable = !data.load_error;
  } catch {
    aiAvailable = false;
  }
  return aiAvailable;
}

/* Streams tokens into onToken; resolves when the stream ends; rejects with
   the error message if the SSE error event or HTTP failure occurs. */
export async function explainSection(section, data, question, onToken) {
  controller = new AbortController();

  const response = await fetch("/ai/explain", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ section, data, question }),
    signal: controller.signal,
  });

  if (!response.ok || !response.body) {
    aiAvailable = false;
    let detail = `HTTP ${response.status}`;
    try { detail = (await response.json()).detail ?? detail; } catch { /* default */ }
    throw new Error(detail);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let index;
    while ((index = buffer.indexOf("\n\n")) !== -1) {
      const frame = buffer.slice(0, index);
      buffer = buffer.slice(index + 2);
      for (const line of frame.split("\n")) {
        if (line.startsWith("data:")) {
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            onToken(JSON.parse(payload));
          } catch { /* ignore malformed frames */ }
        } else if (line === "event: error") {
          throw new Error("AI stream failed; explanation stopped");
        }
      }
    }
  }
}

export function stop() {
  controller?.abort();
  controller = null;
}
