"""Write the public API schema to jyotish_api/public/openapi.v1.json.

Run after changing a route or a model, then review the diff: within ``/v1``
only additions are allowed.
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCHEMA_PATH = ROOT / "jyotish_api" / "public" / "openapi.v1.json"
sys.path.insert(0, str(ROOT))

from jyotish_api.public.app import create_app  # noqa: E402
from jyotish_api.public.settings import Settings  # noqa: E402


def schema() -> dict:
    with tempfile.TemporaryDirectory() as folder:
        settings = Settings(
            token_secret="schema-export-only-not-a-real-secret",
            places_path=Path(folder) / "places.sqlite",
            limits_path=Path(folder) / "limits.sqlite",
        )
        return json.loads(json.dumps(create_app(settings).openapi()))


def main() -> None:
    text = json.dumps(schema(), indent=2, sort_keys=True, ensure_ascii=False)
    SCHEMA_PATH.write_text(text + "\n", encoding="utf-8", newline="\n")
    print(f"Wrote {SCHEMA_PATH}")


if __name__ == "__main__":
    main()
