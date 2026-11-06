"""Lazy GGUF model wrapper (llama-cpp-python, CPU-only)."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Iterator

from .config import settings


class ModelNotLoaded(RuntimeError):
    """Raised when /explain is called before the model is available."""


class LazyModel:
    """Loads the GGUF on first use; never at import time."""

    def __init__(self) -> None:
        self._handle: object | None = None
        self.load_error: str | None = None
        self.loaded: bool = False

    def _ensure_loaded(self) -> None:
        if self.loaded:
            return
        if self.load_error is not None:
            raise ModelNotLoaded(self.load_error)
        s = settings()
        path = str(s["model_path"])
        if not path:
            self.load_error = "GGUF_MODEL_PATH is not set"
            raise ModelNotLoaded(self.load_error)
        if not Path(path).is_file():
            self.load_error = f"GGUF_MODEL_PATH not found: {path}"
            raise ModelNotLoaded(self.load_error)
        try:
            from llama_cpp import Llama

            self._handle = Llama(
                model_path=path,
                n_ctx=int(s["n_ctx"]),
                n_threads=int(s["n_threads"]) or None,
                n_gpu_layers=int(s["n_gpu_layers"]),
                verbose=False,
            )
            self.loaded = True
        except Exception as exc:  # pragma: no cover - depends on runtime
            self.load_error = f"Failed to load model: {exc}"
            raise ModelNotLoaded(self.load_error)

    def stream_generate(self, prompt: str) -> Iterator[str]:
        self._ensure_loaded()
        handle = self._handle
        max_tokens = int(settings()["max_tokens"])
        temperature = float(settings()["temperature"])
        try:
            for chunk in handle.create_completion(
                prompt,
                max_tokens=max_tokens,
                temperature=temperature,
                stream=True,
            ):
                text = chunk.get("choices", [{}])[0].get("text", "")
                if text:
                    yield text
        except Exception as exc:  # pragma: no cover
            raise ModelNotLoaded(f"Generation failed: {exc}")
