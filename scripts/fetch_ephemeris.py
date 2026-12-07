"""Download JPL DE440s into data/ and verify it.

Run at development setup and at image build time. The running application
never downloads anything.
"""

from __future__ import annotations

import hashlib
import sys
import urllib.request
from pathlib import Path

SOURCE = "https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp"
DESTINATION = Path(__file__).resolve().parents[1] / "data" / "de440s.bsp"
EXPECTED_SHA256 = "c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2"


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def main() -> int:
    if DESTINATION.is_file() and _sha256(DESTINATION) == EXPECTED_SHA256:
        print(f"{DESTINATION} is present and verified.")
        return 0
    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    partial = DESTINATION.with_suffix(".part")
    request = urllib.request.Request(SOURCE, headers={"User-Agent": "ephemeris-fetch"})
    with urllib.request.urlopen(request, timeout=300) as response, partial.open("wb") as out:
        for block in iter(lambda: response.read(1 << 20), b""):
            out.write(block)
    observed = _sha256(partial)
    if EXPECTED_SHA256 and observed != EXPECTED_SHA256:
        partial.unlink()
        print(f"Checksum mismatch for {SOURCE}: got {observed}.", file=sys.stderr)
        return 1
    partial.replace(DESTINATION)
    print(f"Downloaded {DESTINATION} ({DESTINATION.stat().st_size} bytes). SHA-256 {observed}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
