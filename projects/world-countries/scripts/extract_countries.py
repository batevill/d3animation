#!/usr/bin/env python3
"""
Extracts all 195 sovereign countries from `dunyo_davlatlari_statistikasi_195.xlsx`
and enriches each record with `world-atlas/countries-50m.json` feature IDs,
accurate mainland [lon, lat] centers, and global rankings (population, area, density).
"""
import json
import os
import re
import subprocess
import xml.etree.ElementTree as ET
import zipfile

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
XLSX_PATH = os.path.join(ROOT_DIR, "dunyo_davlatlari_statistikasi_195.xlsx")
WORLD_50M_PATH = os.path.join(ROOT_DIR, "node_modules", "world-atlas", "countries-50m.json")
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
OUT_JSON_PATH = os.path.join(DATA_DIR, "countries.json")
EN_META_PATH = os.path.join(DATA_DIR, "countries_en_meta.json")
STATS_2026_PATH = os.path.join(DATA_DIR, "countries_stats_2026.json")
ISO_CODES_PATH = "/usr/share/iso-codes/json/iso_3166-1.json"

# Name overrides between Excel English names and world-atlas/countries-50m.json properties.name
ATLAS_NAME_OVERRIDES = {
    "United States": "United States of America",
    "DR Congo": "Dem. Rep. Congo",
    "South Sudan": "S. Sudan",
    "Dominican Republic": "Dominican Rep.",
    "Republic of the Congo": "Congo",
    "Central African Republic": "Central African Rep.",
    "Bosnia and Herzegovina": "Bosnia and Herz.",
    "Equatorial Guinea": "Eq. Guinea",
    "North Macedonia": "Macedonia",
    "Solomon Islands": "Solomon Is.",
    "Sao Tome and Principe": "São Tomé and Principe",
    "Saint Vincent and the Grenadines": "St. Vin. and Gren.",
    "Antigua and Barbuda": "Antigua and Barb.",
    "Saint Kitts and Nevis": "St. Kitts and Nevis",
    "Marshall Islands": "Marshall Is.",
    "Vatican City": "Vatican",
}

# Explicit mainland/capital centers [lon, lat] for transoceanic/antimeridian/missing microstate cases
CENTER_OVERRIDES = {
    "FRA": [2.21, 46.60],
    "USA": [-98.58, 39.83],
    "RUS": [95.00, 62.00],
    "ESP": [-3.70, 40.42],
    "PRT": [-8.22, 39.56],
    "NLD": [5.29, 52.13],
    "DNK": [9.50, 56.26],
    "NOR": [9.50, 61.50],
    "GBR": [-2.50, 54.00],
    "FJI": [178.06, -17.71],
    "KIR": [173.03, 1.45],
    "NZL": [172.80, -41.50],
    "TUV": [179.20, -8.52],
    "IDN": [113.92, -0.79],
    "MYS": [102.00, 4.21],
    "VAT": [12.45, 41.90],
    "MCO": [7.42, 43.74],
    "NRU": [166.93, -0.52],
    "SMR": [12.46, 43.94],
    "SGP": [103.82, 1.35],
    "PLW": [134.58, 7.51],
}

CONTINENT_EN = {
    "Osiyo": "Asia",
    "Afrika": "Africa",
    "Yevropa": "Europe",
    "Shimoliy Amerika": "North America",
    "Janubiy Amerika": "South America",
    "Avstraliya va Okeaniya": "Oceania",
}

REGION_EN = {
    "Avstraliya va Yangi Zelandiya": "Australia and New Zealand",
    "G'arbiy Afrika": "Western Africa",
    "G'arbiy Osiyo": "Western Asia",
    "G'arbiy Yevropa": "Western Europe",
    "Janubi-Sharqiy Osiyo": "Southeast Asia",
    "Janubiy Afrika": "Southern Africa",
    "Janubiy Amerika": "South America",
    "Janubiy Osiyo": "South Asia",
    "Janubiy Yevropa": "Southern Europe",
    "Karib havzasi": "Caribbean",
    "Markaziy Afrika": "Central Africa",
    "Markaziy Amerika": "Central America",
    "Markaziy Osiyo": "Central Asia",
    "Melaneziya": "Melanesia",
    "Mikroneziya": "Micronesia",
    "Polineziya": "Polynesia",
    "Sharqiy Afrika": "Eastern Africa",
    "Sharqiy Osiyo": "East Asia",
    "Sharqiy Yevropa": "Eastern Europe",
    "Shimoliy Afrika": "Northern Africa",
    "Shimoliy Amerika": "North America",
    "Shimoliy Yevropa": "Northern Europe",
}


def iso2_to_flag(iso2):
    if not iso2 or len(iso2) != 2:
        return "🌍"
    return "".join(chr(0x1F1E6 + ord(ch) - ord("A")) for ch in iso2.upper())


def load_iso3_to_iso2():
    if os.path.exists(ISO_CODES_PATH):
        with open(ISO_CODES_PATH, "r", encoding="utf-8") as f:
            entries = json.load(f).get("3166-1", [])
            return {e["alpha_3"].upper(): e["alpha_2"].upper() for e in entries if "alpha_3" in e and "alpha_2" in e}
    return {}


def load_en_meta():
    if os.path.exists(EN_META_PATH):
        with open(EN_META_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}


def load_stats_2026():
    if os.path.exists(STATS_2026_PATH):
        with open(STATS_2026_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}


def compute_atlas_centroids():
    script = """
    import fs from "node:fs";
    import { feature } from "topojson-client";
    import { geoCentroid } from "d3-geo";
    const world = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    const feats = feature(world, world.objects.countries).features;
    const out = {};
    for (const f of feats) {
      const c = geoCentroid(f);
      const name = (f.properties && f.properties.name) || "";
      out[name.toLowerCase()] = {
        id: f.id != null ? String(f.id) : null,
        name,
        center: c.every(Number.isFinite) ? [Number(c[0].toFixed(2)), Number(c[1].toFixed(2))] : null,
      };
    }
    process.stdout.write(JSON.stringify(out));
    """
    res = subprocess.run(["node", "--input-type=module", "-e", script, WORLD_50M_PATH], capture_output=True, text=True, check=True)
    return json.loads(res.stdout)


def parse_xlsx_countries():
    ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(XLSX_PATH) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root.findall("s:si", ns):
                shared.append("".join(t.text or "" for t in si.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")))

        s2 = ET.fromstring(z.read("xl/worksheets/sheet2.xml"))
        rows = []
        for row_el in s2.findall(".//s:sheetData/s:row", ns):
            rnum = int(row_el.attrib["r"])
            if not (5 <= rnum <= 199):
                continue
            vals = {}
            for c in row_el.findall("s:c", ns):
                m = re.match(r"([A-Z]+)", c.attrib.get("r", ""))
                col_idx = 0
                for ch in m.group(1):
                    col_idx = col_idx * 26 + (ord(ch) - ord("A") + 1)
                col_idx -= 1
                t = c.attrib.get("t", "")
                v_el = c.find("s:v", ns)
                is_el = c.find("s:is", ns)
                val = None
                if t == "s" and v_el is not None and v_el.text is not None:
                    val = shared[int(v_el.text)]
                elif t == "inlineStr" and is_el is not None:
                    val = "".join(x.text or "" for x in is_el.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t"))
                elif v_el is not None and v_el.text is not None:
                    raw = v_el.text
                    try:
                        val = int(raw) if "." not in raw and "e" not in raw.lower() else float(raw)
                    except ValueError:
                        val = raw
                vals[col_idx] = val

            pop = int(vals[7])
            area = float(vals[8])
            land = float(vals[9])
            water = max(0.0, round(area - land, 2))
            density = round(pop / land, 2) if land > 0 else 0.0
            rows.append({
                "num": int(vals[0]),
                "uz": str(vals[1]).strip(),
                "en": str(vals[2]).strip(),
                "iso3": str(vals[3]).strip().upper(),
                "capitalUz": str(vals[4]).strip(),
                "continentUz": str(vals[5]).strip(),
                "continentEn": CONTINENT_EN.get(str(vals[5]).strip(), str(vals[5]).strip()),
                "regionUz": str(vals[6]).strip(),
                "pop": pop,
                "area": int(area) if area.is_integer() else round(area, 2),
                "land": int(land) if land.is_integer() else round(land, 2),
                "water": int(water) if water.is_integer() else round(water, 2),
                "density": density,
                "factUz": str(vals[14]).strip(),
            })
    return rows


def main():
    atlas = compute_atlas_centroids()
    countries = parse_xlsx_countries()
    iso_map = load_iso3_to_iso2()
    en_meta = load_en_meta()
    stats_2026_doc = load_stats_2026()
    stats_2026 = stats_2026_doc.get("countries", {})

    for c in countries:
        st = stats_2026.get(c["iso3"])
        if st:
            pop = int(st["pop"])
            land = float(st.get("land") or c["land"])
            area = float(st["area"]) if st.get("area") is not None else max(float(c["area"]), land)
            water = max(0.0, round(area - land, 2))
            density = round(pop / land, 2) if land > 0 else 0.0
            c["pop"] = pop
            c["land"] = int(land) if land.is_integer() else round(land, 2)
            c["area"] = int(area) if area.is_integer() else round(area, 2)
            c["water"] = int(water) if water.is_integer() else round(water, 2)
            c["density"] = density

    # Sort sequentially by updated 2026 population and renumber 1..195
    countries.sort(key=lambda x: (-x["pop"], x["num"]))
    for rank, c in enumerate(countries, 1):
        c["num"] = rank

    total_pop = sum(c["pop"] for c in countries)

    # Rankings
    by_area = sorted(countries, key=lambda x: (-x["area"], x["num"]))
    by_dens = sorted(countries, key=lambda x: (-x["density"], x["num"]))
    area_rank = {c["iso3"]: i + 1 for i, c in enumerate(by_area)}
    dens_rank = {c["iso3"]: i + 1 for i, c in enumerate(by_dens)}

    missing_geo = []
    for c in countries:
        iso2 = iso_map.get(c["iso3"], "")
        meta = en_meta.get(c["iso3"], {})
        reg_key = c["regionUz"].replace("ʻ", "'").replace("’", "'")
        c["iso2"] = iso2
        c["flag"] = iso2_to_flag(iso2)
        c["regionEn"] = REGION_EN.get(reg_key, c["continentEn"])
        if meta.get("capitalUz"):
            c["capitalUz"] = meta["capitalUz"]
        if meta.get("factUz"):
            c["factUz"] = meta["factUz"]
        c["capitalEn"] = meta.get("capitalEn") or c["capitalUz"]
        c["articleEn"] = meta.get("articleEn", "")
        c["titleHookEn"] = meta.get("titleHookEn") or f"{c['en']} Map & Facts!"
        fact_lead = meta.get("factLeadEn") or f"Did you know {c['en']} ranks #{c['num']} in the world by population?"
        c["factLeadEn"] = fact_lead
        if meta.get("factEn"):
            c["factEn"] = meta["factEn"]
        elif fact_lead.startswith("Did you know ") and fact_lead.endswith("?"):
            body = fact_lead[len("Did you know ") : -1].strip()
            c["factEn"] = (body[0].upper() + body[1:] + ".") if body else ""
        else:
            c["factEn"] = fact_lead
        atlas_key = ATLAS_NAME_OVERRIDES.get(c["en"], c["en"]).lower()
        hit = atlas.get(atlas_key)
        c["worldId"] = hit["id"] if hit else None
        c["center"] = CENTER_OVERRIDES.get(c["iso3"]) or (hit["center"] if hit and hit["center"] else [0.0, 20.0])
        c["popRank"] = c["num"]
        c["areaRank"] = area_rank[c["iso3"]]
        c["densityRank"] = dens_rank[c["iso3"]]
        c["worldPopSharePct"] = round((c["pop"] / total_pop) * 100, 3)
        if c["worldId"] is None:
            missing_geo.append(c["iso3"])

    os.makedirs(os.path.dirname(OUT_JSON_PATH), exist_ok=True)
    payload = {
        "totalCount": len(countries),
        "totalPop": total_pop,
        "dataSource": stats_2026_doc.get("source", "UN World Population Prospects (2026)"),
        "updatedAt": stats_2026_doc.get("updated", "2026-12-17"),
        "countries": countries,
    }
    with open(OUT_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)

    print(f"Extracted {len(countries)} countries -> {OUT_JSON_PATH}")
    print(f"Matched world-atlas 50m polygons: {len(countries) - len(missing_geo)}/{len(countries)} (missing: {missing_geo})")


if __name__ == "__main__":
    main()
