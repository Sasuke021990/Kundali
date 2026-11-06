"""Environment configuration for the AI sidecar.

Reads .env from the repo root (python-dotenv) and validates settings.
Model-path validation is boot-time and loud: if GGUF_MODEL_PATH does not
exist, the sidecar refuses to start (no silent fallback).

Full implementation lands in Phase 5.
"""

from __future__ import annotations

import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent


def _load_env() -> None:
    try:
        from dotenv import load_dotenv

        load_dotenv(REPO_ROOT / ".env")
    except ImportError:  # pragma: no cover - dotenv is in requirements
        pass


def env_str(key: str, default: str) -> str:
    return os.environ.get(key, default)


def env_int(key: str, default: int) -> int:
    try:
        return int(os.environ.get(key, default))
    except ValueError:
        return default


def env_float(key: str, default: float) -> float:
    try:
        return float(os.environ.get(key, default))
    except ValueError:
        return default


def settings() -> dict[str, object]:
    _load_env()
    return {
        "host": os.environ.get("AI_HOST", "0.0.0.0"),
        "port": env_int("AI_PORT", 8750),
        "model_path": os.environ.get("GGUF_MODEL_PATH", ""),
        "n_ctx": env_int("GGUF_N_CTX", 2048),
        "n_threads": env_int("GGUF_N_THREADS", 0),
        "n_gpu_layers": env_int("GGUF_N_GPU_LAYERS", 0),
        "max_tokens": env_int("GGUF_MAX_TOKENS", 512),
        "temperature": env_float("GGUF_TEMPERATURE", 0.4),
        "rate_limit": os.environ.get("AI_RATE_LIMIT", "10/min"),
    }
