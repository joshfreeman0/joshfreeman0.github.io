#!/usr/bin/env python3
"""Validate the All-Europe Parliament dataset and core public pages."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "danubia" / "parliament" / "constituencies.json"

CORE_FILES = (
    ROOT / "index.html",
    ROOT / "danubia" / "index.html",
    ROOT / "danubia" / "parliament" / "index.html",
    ROOT / "danubia" / "parliament" / "assets" / "all-europe-parliament-map.png",
)

REMOVED_PATHS = (
    ROOT / "dc-vr",
    ROOT / "governance",
    ROOT / "love-government",
    ROOT / "art" / "links" / "love-government",
    ROOT / "technate",
)

ALLOWED_US_FILES = {
    Path("us") / "moon-base-alpha" / "index.html",
}

EXPECTED_COUNTRIES = 50
EXPECTED_CONSTITUENCIES = 146
EXPECTED_SENATE = 417
EXPECTED_HOUSE = 730
EXPECTED_TOTAL = 1147


def senate_for_population(population: int) -> int:
    if population < 100_000:
        return 1
    if population <= 999_999:
        return 2
    return 3


def fail(message: str) -> None:
    print(f"FAIL: {message}", file=sys.stderr)
    raise SystemExit(1)


def check_removed_paths() -> None:
    for path in REMOVED_PATHS:
        if path.exists():
            fail(f"removed government path is still present: {path.relative_to(ROOT)}")
        print(f"ok  removed {path.relative_to(ROOT)}")

    us_root = ROOT / "us"
    if us_root.exists():
        unexpected = []
        for path in us_root.rglob("*"):
            if path.is_file() and path.relative_to(ROOT) not in ALLOWED_US_FILES:
                unexpected.append(path.relative_to(ROOT).as_posix())
        if unexpected:
            fail("removed government path is still present: us/ (" + ", ".join(sorted(unexpected)) + ")")
        stub = ROOT / "us" / "moon-base-alpha" / "index.html"
        if not stub.is_file():
            fail("missing Moon Base Alpha redirect stub: us/moon-base-alpha/index.html")
        print("ok  us/ contains only the Moon Base Alpha redirect stub")
    else:
        print("ok  removed us")


def check_core_files() -> None:
    for path in CORE_FILES:
        relative = path.relative_to(ROOT)
        if not path.is_file():
            fail(f"missing core file: {relative}")
        if path.stat().st_size <= 0:
            fail(f"empty core file: {relative}")
        print(f"ok  {relative} ({path.stat().st_size} bytes)")


def check_dataset() -> None:
    if not DATA_PATH.is_file():
        fail(f"missing dataset: {DATA_PATH.relative_to(ROOT)}")

    try:
        payload = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        fail(f"constituencies.json does not parse: {exc}")

    if not isinstance(payload, dict):
        fail("constituencies.json must be a JSON object")

    countries = payload.get("countries")
    rows = payload.get("constituencies")
    totals = payload.get("totals")

    if not isinstance(countries, list):
        fail("countries must be a list")
    if not isinstance(rows, list):
        fail("constituencies must be a list")
    if not isinstance(totals, dict):
        fail("totals must be an object")

    if len(countries) != EXPECTED_COUNTRIES:
        fail(f"expected {EXPECTED_COUNTRIES} countries, found {len(countries)}")
    if len(set(countries)) != EXPECTED_COUNTRIES:
        fail("countries list contains duplicates")
    if len(rows) != EXPECTED_CONSTITUENCIES:
        fail(
            f"expected {EXPECTED_CONSTITUENCIES} constituencies, found {len(rows)}"
        )

    row_countries = set()
    senate_sum = 0
    house_sum = 0
    total_sum = 0

    for index, row in enumerate(rows):
        if not isinstance(row, dict):
            fail(f"constituency {index} is not an object")

        code = row.get("code", f"row {index}")
        country = row.get("country")
        population = row.get("population")
        senate = row.get("senate")
        house = row.get("house")
        total_seats = row.get("total_seats")

        if not isinstance(country, str) or not country:
            fail(f"{code}: missing country")
        if not isinstance(population, int):
            fail(f"{code}: population must be an integer")
        if not isinstance(senate, int) or not isinstance(house, int):
            fail(f"{code}: senate and house must be integers")
        if not isinstance(total_seats, int):
            fail(f"{code}: total_seats must be an integer")

        expected_senate = senate_for_population(population)
        if senate != expected_senate:
            fail(
                f"{code}: senate {senate} does not match the 1-2-3 ladder "
                f"for population {population} (expected {expected_senate})"
            )
        if total_seats != senate + house:
            fail(
                f"{code}: total_seats {total_seats} != senate {senate} + house {house}"
            )

        row_countries.add(country)
        senate_sum += senate
        house_sum += house
        total_sum += total_seats

    if len(row_countries) != EXPECTED_COUNTRIES:
        fail(
            f"expected constituencies from {EXPECTED_COUNTRIES} countries, "
            f"found {len(row_countries)}"
        )
    missing = sorted(set(countries) - row_countries)
    extra = sorted(row_countries - set(countries))
    if missing or extra:
        fail(f"country mismatch; missing={missing} extra={extra}")

    if senate_sum != EXPECTED_SENATE:
        fail(f"Senate total {senate_sum} != {EXPECTED_SENATE}")
    if house_sum != EXPECTED_HOUSE:
        fail(f"House total {house_sum} != {EXPECTED_HOUSE}")
    if total_sum != EXPECTED_TOTAL:
        fail(f"seat total {total_sum} != {EXPECTED_TOTAL}")

    header_checks = {
        "countries": EXPECTED_COUNTRIES,
        "constituencies": EXPECTED_CONSTITUENCIES,
        "senate": EXPECTED_SENATE,
        "house": EXPECTED_HOUSE,
        "total_seats": EXPECTED_TOTAL,
    }
    for key, expected in header_checks.items():
        if totals.get(key) != expected:
            fail(f"totals.{key} is {totals.get(key)!r}, expected {expected}")

    print(
        "ok  constituencies.json: "
        f"{len(rows)} constituencies, {len(row_countries)} countries, "
        f"{senate_sum} Senate, {house_sum} House, {total_sum} total"
    )


def main() -> None:
    check_removed_paths()
    check_core_files()
    check_dataset()
    print("PASS")


if __name__ == "__main__":
    main()
