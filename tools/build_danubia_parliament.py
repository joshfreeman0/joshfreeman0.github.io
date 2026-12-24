#!/usr/bin/env python3
"""Build all-Europe Danubia Parliament constituency data, map GeoJSON, and PNG."""
from __future__ import annotations

import json
import math
import os
from collections import defaultdict
from copy import deepcopy

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Polygon as MplPolygon
from matplotlib.collections import PatchCollection
from shapely.geometry import GeometryCollection, MultiPolygon, Polygon, box, mapping, shape
from shapely.ops import transform, unary_union
from shapely.validation import make_valid

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
GIS = "/tmp/danubia-gis"
OUT_DIR = os.path.join(ROOT, "danubia", "parliament")
ASSET_DIR = os.path.join(OUT_DIR, "assets")
ARTIFACT = "/opt/cursor/artifacts/danubia_all_europe_parliament_map.png"

# Existing EU-27 NUTS-1 populations from the design spec (Eurostat 1 Jan 2025).
EU_POP = {
    "SE1": 4244740, "SE2": 4584427, "SE3": 1758543,
    "FI1": 5605317, "FI2": 30654, "DK0": 5992734,
    "EE0": 1369995, "LV0": 1860565, "LT0": 2890664, "IE0": 5440278,
    "NL1": 1773584, "NL2": 3813542, "NL3": 8657526, "NL4": 3799375,
    "BE1": 1271709, "BE2": 6884271, "BE3": 3727515, "LU0": 681973,
    "FR1": 12549288, "FRB": 2588306, "FRC": 2796878, "FRD": 3350982,
    "FRE": 5974447, "FRF": 5550155, "FRG": 3945359, "FRH": 3489252,
    "FRI": 6210839, "FRJ": 6205575, "FRK": 8270088, "FRL": 5285125,
    "FRM": 362253, "FRY": 2304053,
    "DE1": 11245898, "DE2": 13248928, "DE3": 3685265, "DE4": 2556747,
    "DE5": 704881, "DE6": 1862565, "DE7": 6280793, "DE8": 1573597,
    "DE9": 8004489, "DEA": 18034454, "DEB": 4129569, "DEC": 1012141,
    "DED": 4042422, "DEE": 2135597, "DEF": 2959517, "DEG": 2100277,
    "AT1": 4057593, "AT2": 1841811, "AT3": 3297809,
    "CZ0": 10909500, "SK0": 5419451,
    "HU1": 3021343, "HU2": 2871756, "HU3": 3646403, "SI0": 2130850,
    "PL2": 7510458, "PL4": 5949043, "PL5": 3683074, "PL6": 5504196,
    "PL7": 3425297, "PL8": 4941317, "PL9": 5484110,
    "RO1": 4835561, "RO2": 5549383, "RO3": 5139149, "RO4": 3519058,
    "BG3": 3107886, "BG4": 3329474, "HR0": 3874350,
    "PT1": 10878172, "PT2": 244350, "PT3": 264700,
    "ES1": 4323492, "ES2": 4617621, "ES3": 7113886, "ES4": 5580944,
    "ES5": 14799152, "ES6": 10434336, "ES7": 2258866,
    "ITC": 15918461, "ITF": 13381314, "ITG": 6349771, "ITH": 11595006, "ITI": 11698912,
    "EL3": 3764272, "EL4": 1156084, "EL5": 2905231, "EL6": 2546748,
    "MT0": 574250, "CY0": 982966,
}

EU_ZONE = {
    "SE": "Northern & Baltic", "FI": "Northern & Baltic", "DK": "Northern & Baltic",
    "EE": "Northern & Baltic", "LV": "Northern & Baltic", "LT": "Northern & Baltic",
    "IE": "Western & Atlantic", "NL": "Western & Atlantic", "BE": "Western & Atlantic",
    "LU": "Western & Atlantic", "FR": "Western & Atlantic",
    "DE": "Central & Danube Core", "AT": "Central & Danube Core", "CZ": "Central & Danube Core",
    "SK": "Central & Danube Core", "HU": "Central & Danube Core", "SI": "Central & Danube Core",
    "PL": "Central-East & Carpathian", "RO": "Central-East & Carpathian",
    "BG": "Central-East & Carpathian", "HR": "Central-East & Carpathian",
    "PT": "Southern & Mediterranean", "ES": "Southern & Mediterranean",
    "IT": "Southern & Mediterranean", "EL": "Southern & Mediterranean",
    "MT": "Southern & Mediterranean", "CY": "Southern & Mediterranean",
}

BLOC_COLORS = {
    "Northern & Baltic": "#1E5B7A",
    "Western & Atlantic": "#2C5F8A",
    "Central & Danube Core": "#13294B",
    "Central-East & Carpathian": "#2E634D",
    "Southern & Mediterranean": "#8F2438",
    "United Kingdom": "#7A2034",
    "EFTA": "#3D6B8C",
    "Ukraine": "#C59B27",
    "Western Balkans & Moldova": "#3F6B4A",
    "Belarus": "#6B5A3E",
    "European Russia": "#5C4A72",
    "Asian Russia": "#8A7399",
    "Caucasus": "#A15C38",
    "Microstates": "#B0892E",
    "European Turkey": "#9A3B4A",
}

UA_MAP = {
    "UA2": ["UA-14", "UA-09"],
    "UA4": ["UA-48", "UA-51", "UA-65", "UA-43", "UA-40"],
    "UA5": ["UA-05", "UA-61", "UA-68"],
    "UA7": ["UA-21", "UA-26", "UA-46", "UA-77"],
    "UA8": ["UA-07", "UA-18", "UA-56"],
    "UA9": ["UA-35", "UA-53", "UA-71"],
    "UAA": ["UA-59", "UA-63", "UA-74"],
    "UAB": ["UA-12", "UA-23"],
    "UAC": ["UA-32", "UA-30"],
}
UA_META = {
    "UA2": ("Macroregion 2 (Donbas)", "Donetsk, Luhansk", 6162293),
    "UA4": ("Macroregion 4 (Black Sea Coast & Crimea)", "Odesa, Mykolaiv, Kherson, Crimea, Sevastopol", 6905311),
    "UA5": ("Macroregion 5 (Podillia)", "Vinnytsia, Ternopil, Khmelnytskyi", 3760057),
    "UA7": ("Macroregion 7 (Carpathian)", "Lviv, Zakarpattia, Ivano-Frankivsk, Chernivtsi", 5964888),
    "UA8": ("Macroregion 8 (Polissia)", "Volyn, Rivne, Zhytomyr", 3342172),
    "UA9": ("Macroregion 9 (Central)", "Poltava, Cherkasy, Kirovohrad", 3416739),
    "UAA": ("Macroregion A (North-East)", "Kharkiv, Sumy, Chernihiv", 4594048),
    "UAB": ("Macroregion B (Dnipro)", "Dnipro, Zaporizhzhia", 4734947),
    "UAC": ("Macroregion C (Kyiv)", "Kyiv city and Kyiv oblast", 4747380),
}

RU_MAP = {
    "RU-ER01": ["RU-KR", "RU-KO", "RU-ARK", "RU-NEN", "RU-VLG", "RU-MUR"],
    "RU-ER02": ["RU-SPE", "RU-LEN", "RU-NGR", "RU-PSK"],
    "RU-ER03": ["RU-MOW", "RU-MOS", "RU-BRY", "RU-VLA", "RU-IVA", "RU-KLU", "RU-KOS", "RU-ORL", "RU-RYA", "RU-SMO", "RU-TVE", "RU-TUL", "RU-YAR"],
    "RU-ER04": ["RU-ME", "RU-MO", "RU-CU", "RU-KIR", "RU-NIZ"],
    "RU-ER05": ["RU-BEL", "RU-VOR", "RU-KRS", "RU-LIP", "RU-TAM"],
    "RU-ER06": ["RU-KL", "RU-TA", "RU-AST", "RU-VGG", "RU-PNZ", "RU-SAM", "RU-SAR", "RU-ULY"],
    "RU-ER07": ["RU-AD", "RU-DA", "RU-IN", "RU-KB", "RU-KC", "RU-SE", "RU-CE", "RU-KDA", "RU-STA", "RU-ROS"],
    "RU-ER08": ["RU-BA", "RU-UD", "RU-KGN", "RU-ORE", "RU-PER", "RU-SVE", "RU-CHE", "RU-X01~"],
    "RU-ER09": ["RU-AL", "RU-ALT", "RU-KEM", "RU-NVS", "RU-OMS", "RU-TOM", "RU-TYU", "RU-KHM", "RU-YAN"],
    "RU-ER10": ["RU-TY", "RU-KK", "RU-KYA", "RU-IRK"],
    "RU-ER11": ["RU-BU", "RU-SA", "RU-PRI", "RU-KHA", "RU-AMU", "RU-KAM", "RU-MAG", "RU-SAK", "RU-YEV", "RU-CHU", "RU-ZAB"],
    "RU-ER12": ["RU-KGD"],
}
RU_META = {
    "RU-ER01": ("Northern Economic Region", "European Russia", 3990000),
    "RU-ER02": ("Northwestern Economic Region", "European Russia", 8853900),
    "RU-ER03": ("Central Economic Region", "European Russia", 33451900),
    "RU-ER04": ("Volga-Vyatka Economic Region", "European Russia", 6744700),
    "RU-ER05": ("Central Black Earth Economic Region", "European Russia", 6846800),
    "RU-ER06": ("Volga Economic Region", "European Russia", 15542000),
    "RU-ER07": ("North Caucasus Economic Region", "European Russia", 20791200),
    "RU-ER08": ("Ural Economic Region", "European Russia", 18121300),
    "RU-ER09": ("West Siberian Economic Region", "Asian Russia", 14400200),
    "RU-ER10": ("East Siberian Economic Region", "Asian Russia", 6024400),
    "RU-ER11": ("Far Eastern Economic Region", "Asian Russia", 7860200),
    "RU-ER12": ("Kaliningrad Economic Region", "European Russia", 1032900),
}

UK_POP = {
    "TLC": 2760678, "TLD": 7737414, "TLE": 5672962, "TLF": 5063164,
    "TLG": 6187204, "TLH": 6576306, "TLI": 9089736, "TLJ": 9642942,
    "TLK": 5889695, "TLL": 3186581, "TLM": 5546900, "TLN": 1927855,
}
UK_NAMES = {
    "TLC": "North East England", "TLD": "North West England",
    "TLE": "Yorkshire and the Humber", "TLF": "East Midlands",
    "TLG": "West Midlands", "TLH": "East of England", "TLI": "London",
    "TLJ": "South East England", "TLK": "South West England",
    "TLL": "Wales", "TLM": "Scotland", "TLN": "Northern Ireland",
}

EXTRA = [
    # code, name, country, country_code, bloc, status, pop, source, geom
    ("NO0", "Norway", "Norway", "NO", "EFTA", "EFTA / EEA associate", 5594340, "Eurostat 1 Jan 2025", "nuts"),
    ("CH0", "Switzerland", "Switzerland", "CH", "EFTA", "EFTA associate", 9051029, "Eurostat 1 Jan 2025", "nuts"),
    ("IS0", "Iceland", "Iceland", "IS", "EFTA", "EFTA / EEA associate", 389444, "Eurostat 1 Jan 2025", "nuts"),
    ("LI0", "Liechtenstein", "Liechtenstein", "LI", "EFTA", "EFTA / EEA associate", 40886, "Eurostat 1 Jan 2025", "nuts"),
    ("AL0", "Albania", "Albania", "AL", "Western Balkans & Moldova", "EU candidate", 2363314, "Eurostat 1 Jan 2025", "nuts"),
    ("BA0", "Bosnia and Herzegovina", "Bosnia and Herzegovina", "BA", "Western Balkans & Moldova", "EU candidate", 3402000, "2025 estimate (BHAS / spec)", "nuts"),
    ("XK0", "Kosovo", "Kosovo", "XK", "Western Balkans & Moldova", "Potential candidate", 1585566, "2024 census", "nuts"),
    ("ME0", "Montenegro", "Montenegro", "ME", "Western Balkans & Moldova", "EU candidate", 623327, "Eurostat 1 Jan 2025", "nuts"),
    ("MK0", "North Macedonia", "North Macedonia", "MK", "Western Balkans & Moldova", "EU candidate", 1822612, "Eurostat 1 Jan 2025", "nuts"),
    ("RS1", "Serbia — North", "Serbia", "RS", "Western Balkans & Moldova", "EU candidate", 3402442, "Eurostat 1 Jan 2025", "nuts"),
    ("RS2", "Serbia — South", "Serbia", "RS", "Western Balkans & Moldova", "EU candidate", 3165341, "Eurostat 1 Jan 2025", "nuts"),
    ("MD0", "Moldova", "Moldova", "MD", "Western Balkans & Moldova", "EU candidate", 2388571, "Eurostat 1 Jan 2025", "cntr"),
    ("BY0", "Belarus", "Belarus", "BY", "Belarus", "Reserved democratic seat", 9056080, "Belstat 1 Jan 2026", "cntr"),
    ("GE0", "Georgia", "Georgia", "GE", "Caucasus", "EU candidate / associate", 3704506, "Eurostat 1 Jan 2025", "cntr"),
    ("AM0", "Armenia", "Armenia", "AM", "Caucasus", "Eastern Partnership associate", 3076252, "Eurostat 1 Jan 2025", "cntr"),
    ("AZ0", "Azerbaijan", "Azerbaijan", "AZ", "Caucasus", "Eastern Partnership associate", 10224889, "Eurostat 1 Jan 2025", "cntr"),
    ("AD0", "Andorra", "Andorra", "AD", "Microstates", "European microstate", 89058, "Govern d'Andorra 31 Dec 2025", "cntr"),
    ("MC0", "Monaco", "Monaco", "MC", "Microstates", "European microstate", 38423, "Eurostat 1 Jan 2025", "cntr"),
    ("SM0", "San Marino", "San Marino", "SM", "Microstates", "European microstate", 34172, "San Marino statistics 31 Dec 2025", "cntr"),
    ("VA0", "Vatican City", "Vatican City", "VA", "Microstates", "European microstate", 882, "Vatican Governorate 31 Dec 2024", "cntr"),
]


def load_geojson(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def as_geom(feat):
    g = shape(feat["geometry"])
    if not g.is_valid:
        g = make_valid(g)
    return g


def polygonal(g):
    if g.is_empty:
        return g
    if g.geom_type in ("Polygon", "MultiPolygon"):
        return g
    if g.geom_type == "GeometryCollection":
        parts = [p for p in g.geoms if p.geom_type in ("Polygon", "MultiPolygon")]
        return unary_union(parts) if parts else Polygon()
    return g.buffer(0)


def simplify_geom(g, tol):
    g = polygonal(g)
    if g.is_empty:
        return g
    s = g.simplify(tol, preserve_topology=True)
    return polygonal(s if not s.is_empty else g)


def round_coords(obj, nd=4):
    if isinstance(obj, (list, tuple)):
        if obj and isinstance(obj[0], (int, float)):
            return [round(float(obj[0]), nd), round(float(obj[1]), nd)]
        return [round_coords(x, nd) for x in obj]
    return obj


def shift_lon(g, delta):
    return transform(lambda x, y, z=None: (x + delta, y), g)


def unwrap_russia_east(g):
    """Move western-hemisphere Far East pieces across the antimeridian."""
    g = polygonal(g)
    if g.is_empty:
        return g
    polys = list(g.geoms) if g.geom_type == "MultiPolygon" else [g]
    out = []
    for p in polys:
        minx, _, maxx, _ = p.bounds
        if maxx < 0:
            out.append(shift_lon(p, 360))
        else:
            out.append(p)
    return unary_union(out)


def sainte_lague(populations, seats):
    n = len(populations)
    alloc = [0] * n
    for _ in range(seats):
        best = max(range(n), key=lambda i: (populations[i] / (2 * alloc[i] + 1), populations[i], -i))
        alloc[best] += 1
    return alloc


def allocate_house(populations, house_total, floor=3):
    """Give every constituency the floor, then apportion the rest by Sainte-Laguë."""
    n = len(populations)
    base = [floor] * n
    remaining = house_total - floor * n
    if remaining < 0:
        raise SystemExit("House size is smaller than the seat floor")
    extra = sainte_lague(populations, remaining)
    return [b + e for b, e in zip(base, extra)]


def extract_eu_meta():
    html_path = os.path.join(OUT_DIR, "index.html")
    html = open(html_path, encoding="utf-8").read()
    marker = "const DATA = "
    if marker in html and "const ZONE_COLORS" in html:
        start = html.index(marker) + len(marker)
        end = html.index(";\n\nconst ZONE_COLORS", start)
        data = json.loads(html[start:end])
        return {b["code"]: b for b in data["main_chamber"]["benches"]}
    cached = os.path.join(OUT_DIR, "constituencies.json")
    if os.path.exists(cached):
        payload = json.load(open(cached, encoding="utf-8"))
        return {
            r["code"]: {
                "english_name": r["name"],
                "official_name": r.get("official_name", r["name"]),
                "country": r["country"],
                "country_code": r["country_code"],
                "cities": r.get("cities", ""),
            }
            for r in payload["constituencies"]
            if r["code"] in EU_POP
        }
    raise SystemExit("Cannot recover EU-27 NUTS-1 metadata")


def feature_index(fc, key):
    out = {}
    for f in fc["features"]:
        out[f["properties"][key]] = f
    return out


def main():
    os.makedirs(ASSET_DIR, exist_ok=True)
    os.makedirs("/opt/cursor/artifacts", exist_ok=True)

    eu_meta = extract_eu_meta()
    nuts1 = load_geojson(os.path.join(GIS, "nuts1.geojson"))
    cntr = load_geojson(os.path.join(GIS, "cntr.geojson"))
    uk = load_geojson(os.path.join(GIS, "uk_itl1.geojson"))
    ne1 = load_geojson(os.path.join(GIS, "ne_admin1.geojson"))

    nuts_by_id = {f["properties"]["NUTS_ID"]: f for f in nuts1["features"]}
    cntr_by_id = {f["properties"]["CNTR_ID"]: f for f in cntr["features"]}
    uk_by_id = {f["properties"]["ITL121CD"]: f for f in uk["features"]}
    ne_by_iso = {}
    for f in ne1["features"]:
        iso = f["properties"].get("iso_3166_2")
        if iso:
            ne_by_iso[iso] = f

    geoms = {}
    rows = []

    # EU-27 NUTS-1
    for code, pop in EU_POP.items():
        meta = eu_meta[code]
        cc = meta["country_code"]
        rows.append({
            "code": code,
            "name": meta["english_name"],
            "official_name": meta["official_name"],
            "country": meta["country"],
            "country_code": cc,
            "bloc": EU_ZONE[cc],
            "status": "EU member · full voting",
            "population": pop,
            "population_source": "Eurostat 1 Jan 2025",
            "cities": meta.get("cities", ""),
            "voting": "full",
        })
        geoms[code] = as_geom(nuts_by_id[code])

    # UK ITL1
    for code, pop in UK_POP.items():
        rows.append({
            "code": code,
            "name": UK_NAMES[code],
            "official_name": UK_NAMES[code],
            "country": "United Kingdom",
            "country_code": "UK",
            "bloc": "United Kingdom",
            "status": "Associate · UK ITL1",
            "population": pop,
            "population_source": "ONS mid-2024",
            "cities": "",
            "voting": "associate",
        })
        geoms[code] = as_geom(uk_by_id[code])

    # GISCO / country extras except TR1 handled separately
    for code, name, country, cc, bloc, status, pop, source, geom_src in EXTRA:
        rows.append({
            "code": code, "name": name, "official_name": name, "country": country,
            "country_code": cc, "bloc": bloc, "status": status, "population": pop,
            "population_source": source, "cities": "", "voting": "associate",
        })
        if geom_src == "nuts":
            geoms[code] = as_geom(nuts_by_id[code])
        else:
            geoms[code] = as_geom(cntr_by_id[cc if cc != "UK" else "UK"])

    # Ukraine macroregions
    for code, isos in UA_MAP.items():
        name, cities, pop = UA_META[code]
        parts = [as_geom(ne_by_iso[i]) for i in isos]
        geoms[code] = unary_union(parts)
        rows.append({
            "code": code, "name": name, "official_name": name, "country": "Ukraine",
            "country_code": "UA", "bloc": "Ukraine",
            "status": "EU candidate · NUTS-UA Order No. 216",
            "population": pop,
            "population_source": "SSSU 1 Jan 2022; Crimea/Sevastopol Rosstat 1 Jan 2025",
            "cities": cities, "voting": "associate",
        })

    # Russia economic regions
    for code, isos in RU_MAP.items():
        name, zone, pop = RU_META[code]
        parts = []
        missing = []
        for i in isos:
            if i not in ne_by_iso:
                missing.append(i)
                continue
            parts.append(as_geom(ne_by_iso[i]))
        if missing:
            raise SystemExit(f"Missing RU units for {code}: {missing}")
        g = unary_union(parts)
        if code in ("RU-ER09", "RU-ER10", "RU-ER11"):
            g = unwrap_russia_east(g)
        geoms[code] = g
        rows.append({
            "code": code, "name": name, "official_name": name, "country": "Russia",
            "country_code": "RU", "bloc": zone,
            "status": "Continental associate · OKER economic region",
            "population": pop, "population_source": "Rosstat 1 Jan 2025",
            "cities": "", "voting": "associate",
        })

    # European Turkey: TR1 Istanbul + East Thrace
    thrace = unary_union([
        as_geom(nuts_by_id["TR1"]),
        as_geom(ne_by_iso["TR-22"]),
        as_geom(ne_by_iso["TR-39"]),
        as_geom(ne_by_iso["TR-59"]),
    ])
    geoms["TR1"] = thrace
    rows.append({
        "code": "TR1",
        "name": "Istanbul & East Thrace (European Turkey)",
        "official_name": "TR1 İstanbul and East Thrace",
        "country": "Turkey",
        "country_code": "TR",
        "bloc": "European Turkey",
        "status": "European Turkey associate · TR1 plus East Thrace",
        "population": 15701602 + 2010474,
        "population_source": "Eurostat Istanbul 1 Jan 2025 + TÜİK East Thrace 2025",
        "cities": "Istanbul, Edirne, Tekirdağ, Kırklareli",
        "voting": "associate",
    })

    # Seat allocation
    rows.sort(key=lambda r: (r["bloc"], r["country"], r["code"]))
    pops = [r["population"] for r in rows]
    n = len(rows)
    house_total = 5 * n
    house = allocate_house(pops, house_total, 3)
    for r, h in zip(rows, house):
        r["senate"] = 1 if r["population"] < 100000 else 3
        r["house"] = h
        r["total_seats"] = r["senate"] + h

    countries = sorted({r["country"] for r in rows})
    senate_total = sum(r["senate"] for r in rows)
    totals = {
        "countries": len(countries),
        "constituencies": n,
        "federal_district": "DN0",
        "population": sum(pops),
        "senate": senate_total,
        "house": sum(house),
        "total_seats": senate_total + sum(house),
        "house_method": "3-seat floor for every constituency, then Sainte-Laguë for the remaining House seats; House size = 5 × constituencies",
        "senate_method": "3 Senate seats per constituency, scaled to 1 Senate seat for constituencies under 100,000 residents",
    }

    payload = {
        "title": "Danubia Parliament — All-Europe NUTS-1 Constituencies",
        "generated": "2026-12-24",
        "dn0": {
            "code": "DN0",
            "name": "Danubia Federal Capital District",
            "lon": 17.1605,
            "lat": 48.0067,
            "senate": 0,
            "house": 0,
            "role": "Non-voting presiding chair",
        },
        "totals": totals,
        "bloc_colors": BLOC_COLORS,
        "countries": countries,
        "constituencies": rows,
    }

    # GeoJSON for the interactive map
    features = []
    for r in rows:
        tol = 0.04 if r["code"].startswith("RU-ER") or r["code"] in UK_POP else 0.02
        if r["code"] in ("VA0", "MC0", "SM0", "LI0", "AD0"):
            tol = 0.002
        g = simplify_geom(geoms[r["code"]], tol)
        if g.is_empty:
            raise SystemExit("Empty geometry for " + r["code"])
        gj = mapping(g)
        gj["coordinates"] = round_coords(gj["coordinates"], 4)
        features.append({
            "type": "Feature",
            "properties": {
                "code": r["code"],
                "name": r["name"],
                "country": r["country"],
                "bloc": r["bloc"],
                "population": r["population"],
                "senate": r["senate"],
                "house": r["house"],
            },
            "geometry": gj,
        })

    geo = {"type": "FeatureCollection", "features": features}

    json_path = os.path.join(OUT_DIR, "constituencies.json")
    geo_path = os.path.join(OUT_DIR, "europe-nuts1.geojson")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    with open(geo_path, "w", encoding="utf-8") as f:
        json.dump(geo, f, ensure_ascii=False, separators=(",", ":"))

    render_png(payload, geoms)
    print(json.dumps(totals, indent=2))
    print("countries:", ", ".join(countries))
    print("wrote", json_path, os.path.getsize(json_path))
    print("wrote", geo_path, os.path.getsize(geo_path))
    print("png", ARTIFACT, os.path.getsize(ARTIFACT))


def iter_polys(g):
    g = polygonal(g)
    if g.is_empty:
        return
    if g.geom_type == "Polygon":
        yield g
    elif g.geom_type == "MultiPolygon":
        for p in g.geoms:
            yield p


def project_factory(lon0, lat0, lon1, lat1, x0, y0, x1, y1):
    """Project lon/lat into Matplotlib axes, with north at the top."""
    def proj(lon, lat):
        x = x0 + (lon - lon0) / (lon1 - lon0) * (x1 - x0)
        y = y0 + (lat - lat0) / (lat1 - lat0) * (y1 - y0)
        return x, y
    return proj


def clip_to_window(g, lon0, lat0, lon1, lat1):
    g = polygonal(g)
    if g.is_empty:
        return g
    try:
        return polygonal(g.intersection(box(lon0, lat0, lon1, lat1)))
    except Exception:
        return g


def draw_geom(ax, g, proj, facecolor, edgecolor="#F6F3EC", lw=0.35, z=2, hole_color="#D7E3EF"):
    for poly in iter_polys(g):
        xs, ys = zip(*[proj(lon, lat) for lon, lat in poly.exterior.coords])
        ax.add_patch(MplPolygon(list(zip(xs, ys)), closed=True, facecolor=facecolor,
                                edgecolor=edgecolor, linewidth=lw, zorder=z))
        for hole in poly.interiors:
            hx, hy = zip(*[proj(lon, lat) for lon, lat in hole.coords])
            ax.add_patch(MplPolygon(list(zip(hx, hy)), closed=True, facecolor=hole_color,
                                    edgecolor=edgecolor, linewidth=lw, zorder=z + 0.1))


def geom_centroid_in_window(g, lon0, lat0, lon1, lat1):
    g = polygonal(g)
    if g.is_empty:
        return None
    c = g.representative_point()
    if lon0 <= c.x <= lon1 and lat0 <= c.y <= lat1:
        return c.x, c.y
    # try unwrapped
    if c.x > 180:
        x = c.x - 360
        if lon0 <= x <= lon1 and lat0 <= c.y <= lat1:
            return x, c.y
    return None


def render_png(payload, geoms):
    rows = {r["code"]: r for r in payload["constituencies"]}
    fig = plt.figure(figsize=(20, 13.4), dpi=130, facecolor="#F6F3EC")
    ax = fig.add_axes([0.025, 0.075, 0.70, 0.80])
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")

    lon0, lat0, lon1, lat1 = -25.0, 34.0, 50.0, 71.8
    proj = project_factory(lon0, lat0, lon1, lat1, 1.2, 2.4, 98.8, 97.6)
    ax.add_patch(FancyBboxPatch((0.3, 1.2), 99.4, 97.4, boxstyle="round,pad=0.15,rounding_size=1.1",
                                facecolor="#D7E3EF", edgecolor="#13294B", linewidth=1.2, zorder=0))

    skip_main = {"RU-ER09", "RU-ER10", "RU-ER11", "FRY", "ES7", "PT2", "PT3"}
    draw_order = sorted(geoms, key=lambda c: 1 if c in ("VA0", "SM0", "MC0", "LI0", "AD0") else 0)
    for code in draw_order:
        if code in skip_main:
            continue
        g = clip_to_window(geoms[code], lon0 - 1, lat0 - 1, lon1 + 1, lat1 + 1)
        if g.is_empty:
            continue
        draw_geom(ax, g, proj, BLOC_COLORS[rows[code]["bloc"]], lw=0.28, z=2)

    for code, lon, lat in (("AD0", 1.52, 42.51), ("MC0", 7.42, 43.74), ("SM0", 12.46, 43.94),
                           ("VA0", 12.45, 41.90), ("LI0", 9.55, 47.16), ("MT0", 14.4, 35.9)):
        x, y = proj(lon, lat)
        ax.scatter([x], [y], s=18, c=BLOC_COLORS[rows[code]["bloc"]], edgecolors="#FFFDF9",
                   linewidths=0.4, zorder=6)

    dx, dy = proj(17.1605, 48.0067)
    ax.scatter([dx], [dy], s=95, marker="D", c="#C59B27", edgecolors="#0B1A32", linewidths=0.8, zorder=7)
    ax.text(dx + 1.2, dy + 1.2, "DN0 Danubia", fontsize=8, color="#13294B", fontweight="bold", zorder=8)

    label_codes = [
        "TLM", "IE0", "NO0", "SE3", "FI1", "IS0", "DK0", "DE2", "DEA", "FR1", "FRK",
        "ES3", "ITC", "ITI", "PL9", "UAC", "BY0", "RO3", "EL3",
        "TR1", "RU-ER03", "RU-ER02", "RU-ER12", "CH0", "AT1", "HU1", "UA4",
    ]
    for code in label_codes:
        pt = geom_centroid_in_window(clip_to_window(geoms[code], lon0, lat0, lon1, lat1), lon0, lat0, lon1, lat1)
        if not pt:
            continue
        x, y = proj(*pt)
        ax.text(x, y, code, fontsize=6.1, color="white", ha="center", va="center",
                fontweight="bold", zorder=5)

    fig.text(0.03, 0.955, "DANUBIA PARLIAMENT", fontsize=11, color="#C59B27", fontweight="bold",
             fontfamily="DejaVu Serif")
    fig.text(0.03, 0.915, "All-Europe NUTS-1 Map", fontsize=26, color="#13294B",
             fontfamily="DejaVu Serif", fontweight="bold")
    t = payload["totals"]
    fig.text(0.03, 0.888,
             f"{t['countries']} European countries  ·  {t['constituencies']} constituencies  ·  "
             f"Senate {t['senate']}  ·  House {t['house']}  ·  Total seats {t['total_seats']}  ·  DN0 chair",
             fontsize=10.5, color="#5A6678")

    lax = fig.add_axes([0.745, 0.455, 0.23, 0.425])
    lax.axis("off")
    lax.set_xlim(0, 1)
    lax.set_ylim(0, 1)
    lax.add_patch(FancyBboxPatch((0.02, 0.02), 0.96, 0.96, boxstyle="round,pad=0.02,rounding_size=0.03",
                                 facecolor="#FFFDF9", edgecolor="#DCD5C5", linewidth=1.0))
    lax.text(0.08, 0.93, "Blocs", fontsize=13, color="#13294B", fontweight="bold", fontfamily="DejaVu Serif")
    y = 0.87
    for bloc, color in BLOC_COLORS.items():
        lax.add_patch(plt.Rectangle((0.08, y - 0.012), 0.07, 0.028, facecolor=color, edgecolor="#13294B", lw=0.3))
        lax.text(0.18, y, bloc, fontsize=8.4, color="#1B2432", va="center")
        y -= 0.052
    lax.scatter([0.115], [y + 0.01], s=40, marker="D", c="#C59B27", edgecolors="#0B1A32")
    lax.text(0.18, y + 0.01, "DN0 Danubia (chair)", fontsize=8.4, color="#1B2432", va="center")

    def inset(rect, title, window, codes):
        iax = fig.add_axes(rect)
        iax.set_facecolor("#D7E3EF")
        iax.set_xticks([])
        iax.set_yticks([])
        for sp in iax.spines.values():
            sp.set_color("#13294B")
            sp.set_linewidth(0.8)
        wlon0, wlat0, wlon1, wlat1 = window
        iax.set_xlim(min(wlon0, wlon1), max(wlon0, wlon1))
        # Keep north at the top of every inset, matching the main map.
        iax.set_ylim(min(wlat0, wlat1), max(wlat0, wlat1))
        for code in codes:
            g = clip_to_window(geoms[code], wlon0, wlat0, wlon1, wlat1)
            color = BLOC_COLORS[rows[code]["bloc"]]
            for poly in iter_polys(g):
                xs, ys = poly.exterior.xy
                iax.fill(xs, ys, facecolor=color, edgecolor="#F6F3EC", linewidth=0.35)
            if not g.is_empty:
                pt = g.representative_point()
                iax.text(pt.x, pt.y, code, fontsize=6.2, color="white", ha="center", va="center", fontweight="bold")
        iax.set_title(title, fontsize=8, color="#13294B", pad=3)

    inset([0.745, 0.292, 0.072, 0.145], "Azores PT2", (-32.2, 36.6, -24.6, 40.1), ["PT2"])
    inset([0.824, 0.292, 0.072, 0.145], "Madeira PT3", (-17.55, 29.9, -15.55, 33.35), ["PT3"])
    inset([0.903, 0.292, 0.072, 0.145], "Canaries ES7", (-18.4, 27.5, -13.3, 29.5), ["ES7"])
    inset([0.745, 0.078, 0.23, 0.195], "Asian Russia · ER09 West Siberia · ER10 East Siberia · ER11 Far East",
          (58, 48, 192, 78.5), ["RU-ER09", "RU-ER10", "RU-ER11"])

    fig.text(0.03, 0.038,
             "Constituencies follow Eurostat NUTS 2024, UK ITL1, Ukraine Order No. 216, and Russia’s 12 OKER economic regions.  "
             "House seats use a 3-seat floor, then Sainte-Laguë.  Crimea and Sevastopol are counted in Ukraine UA4.  "
             "TR1 is labeled as European Turkey (Istanbul & East Thrace).  FRY remains an EU outermost constituency.",
             fontsize=8, color="#5A6678")
    fig.text(0.03, 0.016, "joshfreeman.org/danubia/parliament/  ·  Boundaries: Eurostat GISCO, ONS, Natural Earth",
             fontsize=8, color="#13294B")

    site_png = os.path.join(ASSET_DIR, "all-europe-parliament-map.png")
    fig.savefig(site_png, dpi=130, facecolor=fig.get_facecolor())
    fig.savefig(ARTIFACT, dpi=130, facecolor=fig.get_facecolor())
    plt.close(fig)


if __name__ == "__main__":
    main()
