"""Download the GeoNames files the place database is built from.

About 31 MB from download.geonames.org. GeoNames data is licensed CC BY 4.0.
"""

from __future__ import annotations

import io
import shutil
import urllib.request
import zipfile
from collections.abc import Callable
from pathlib import Path
from typing import IO

BASE_URL = "https://download.geonames.org/export/dump/"
ARCHIVES = {"IN.zip": "IN.txt", "cities500.zip": "cities500.txt"}
FILES = ("admin1CodesASCII.txt", "admin2Codes.txt")


def _open_url(url: str) -> IO[bytes]:
    request = urllib.request.Request(url, headers={"User-Agent": "jyotish-places"})
    return urllib.request.urlopen(request, timeout=300)


def _save(stream: IO[bytes], target: Path) -> None:
    partial = target.with_name(target.name + ".partial")
    with partial.open("wb") as out:
        shutil.copyfileobj(stream, out)
    partial.replace(target)


def fetch(destination: Path, open_url: Callable[[str], IO[bytes]] = _open_url) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    for archive, member in ARCHIVES.items():
        with open_url(BASE_URL + archive) as response:
            packed = io.BytesIO(response.read())
        # Only the named member is read, so nothing else in the archive is written.
        with zipfile.ZipFile(packed) as zipped, zipped.open(member) as stream:
            _save(stream, destination / member)
        print(f"{member}: {(destination / member).stat().st_size / 1e6:.1f} MB")
    for name in FILES:
        with open_url(BASE_URL + name) as response:
            _save(response, destination / name)
        print(f"{name}: {(destination / name).stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    fetch(Path(__file__).resolve().parent.parent / "data" / "geonames")
