"""AI sidecar process: uvicorn on AI_HOST/AI_PORT (default 0.0.0.0:8750).

Crash-isolated from the astrology APIs. Serves /health, /status, /explain (SSE).
"""

from __future__ import annotations

import asyncio
import json
from typing import Any, AsyncIterator

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse

from .config import env_int, env_str, settings
from .model import LazyModel, ModelNotLoaded
from .prompts import SECTIONS, build_prompt

app = FastAPI(title="AI sidecar", docs_url=None, redoc_url=None)

model = LazyModel()


def _validate_boot_paths() -> None:
    """Loud boot-time validation of the model path. No silent fallback."""
    s = settings()
    path = str(s["model_path"])
    if not path:
        raise SystemExit(
            "GGUF_MODEL_PATH is not set. Download the model manually and point "
            ".env at the file. See README for Hugging Face URLs."
        )
    from pathlib import Path

    if not Path(path).is_file():
        raise SystemExit(f"GGUF_MODEL_PATH not found: {path}")


@app.get("/health", include_in_schema=False)
def health() -> dict[str, str]:
    return {"status": "ok", "service": "ai-sidecar"}


@app.get("/status", include_in_schema=False)
def status() -> dict[str, Any]:
    return {
        "ok": model.loaded and model.load_error is None,
        "sections": list(SECTIONS),
        "load_error": model.load_error,
    }


@app.post("/explain", include_in_schema=False)
async def explain(body: dict[str, Any]) -> StreamingResponse:
    section = str(body.get("section", "") or "")
    if section not in SECTIONS:
        raise HTTPException(status_code=400, detail=f"Unknown section: {section}")
    data = body.get("data", {}) or {}
    question = body.get("question")
    prompt = build_prompt(section, data if isinstance(data, dict) else {}, question if isinstance(question, str) else None)

    async def stream() -> AsyncIterator[bytes]:
        try:
            for token in model.stream_generate(prompt):
                payload = json.dumps({"token": token}, ensure_ascii=False)
                yield f"data: {payload}\n\n".encode("utf-8")
                await asyncio.sleep(0)
        except ModelNotLoaded as exc:
            err = json.dumps({"error": str(exc)}, ensure_ascii=False)
            yield f"event: error\ndata: {err}\n\n".encode("utf-8")
        except Exception as exc:  # pragma: no cover
            err = json.dumps({"error": str(exc)}, ensure_ascii=False)
            yield f"event: error\ndata: {err}\n\n".encode("utf-8")
        yield "data: [DONE]\n\n".encode("utf-8")

    return StreamingResponse(stream(), media_type="text/event-stream")


def main() -> None:
    _validate_boot_paths()
    host = env_str("AI_HOST", "0.0.0.0")
    port = env_int("AI_PORT", 8750)
    import uvicorn

    uvicorn.run(app, host=host, port=port)


if __name__ == "__main__":
    main()
