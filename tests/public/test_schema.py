"""The released schema is committed; a change to it must be deliberate."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))

import export_openapi  # noqa: E402


def test_schema_matches_the_committed_copy():
    committed = json.loads(export_openapi.SCHEMA_PATH.read_text(encoding="utf-8"))
    assert export_openapi.schema() == committed, "run scripts/export_openapi.py and review the diff"


def test_schema_says_which_routes_need_a_token():
    schema = export_openapi.schema()
    assert schema["components"]["securitySchemes"]["installToken"]["scheme"] == "bearer"
    for path, operations in schema["paths"].items():
        for operation in operations.values():
            wanted = path.startswith("/v1/") and path != "/v1/install"
            assert (operation.get("security") == [{"installToken": []}]) is wanted, path


def test_schema_describes_the_errors_the_server_really_sends():
    paths = export_openapi.schema()["paths"]
    for path, operations in paths.items():
        if not path.startswith("/v1/"):
            continue
        for operation in operations.values():
            responses = operation["responses"]
            assert "422" not in responses, path
            assert responses["400"]["content"]["application/json"]["schema"]["$ref"].endswith("ErrorBody")
