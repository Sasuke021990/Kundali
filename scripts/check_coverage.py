"""How many real birthplaces can be found in the place database?

    python scripts/check_coverage.py birthplaces.csv data/places.sqlite

The CSV holds ``state,place`` lines for India, with state names. A place counts
as found only when a name in the database matches it in full.
"""

from __future__ import annotations

import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from jyotish_api.public.places import PlaceStore, normalise  # noqa: E402


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(__doc__)
        return 2
    lines_path, database = Path(argv[0]), Path(argv[1])
    store = PlaceStore(database)
    states = {normalise(item["name"]): item["code"] for item in store.states("IN")}
    with lines_path.open(encoding="utf-8-sig", newline="") as handle:
        rows = [row for row in csv.reader(handle) if len(row) >= 2 and any(row)]
    if rows and [cell.strip().lower() for cell in rows[0][:2]] == ["state", "place"]:
        rows = rows[1:]

    found = 0
    for state, place in ((row[0].strip(), row[1].strip()) for row in rows):
        code = states.get(normalise(state))
        if code is None:
            print(f"missing: {state},{place} (unknown state)")
        elif store.exact_count("IN", code, place):
            found += 1
        else:
            similar = store.search("IN", code, place, limit=1)[1]
            note = f" ({similar} similar)" if similar else ""
            print(f"missing: {state},{place}{note}")
    share = round(100 * found / len(rows)) if rows else 0
    print(f"found {found} of {len(rows)} ({share}%)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
