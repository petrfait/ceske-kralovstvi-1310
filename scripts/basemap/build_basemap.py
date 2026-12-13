"""Vyrobí podklad mapy: stínovaný reliéf, řeky a přibližné hranice zemí.

Vstupy (stáhnou se do pracovní složky, do repozitáře nepatří):
  - výšky:   AWS Terrain Tiles (Mapzen/Tilezen, formát Terrarium)
  - řeky:    OpenStreetMap přes Overpass API (ODbL)
  - hranice: Natural Earth 10m (volné dílo) + ručně určené body historických hranic

Výstupy:
  - public/basemap/relief.webp
  - data/geo/rivers.json
  - data/geo/borders.json

Spuštění:
  python3 -m venv .venv && .venv/bin/pip install numpy pillow shapely
  .venv/bin/python scripts/basemap/build_basemap.py <pracovni-slozka>
"""

import io
import json
import math
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from shapely.geometry import LineString, MultiLineString, Point, Polygon, shape
from shapely.ops import linemerge, split, unary_union

ROOT = Path(__file__).resolve().parents[2]
WORK = Path(sys.argv[1]).resolve()
UA = {"User-Agent": "history-map-build/0.1"}

# Rozsah podkladu: jih, západ, sever, východ. Stejné hodnoty čte aplikace z borders.json.
S, W, N, E = 47.9, 11.2, 51.5, 18.0
ZOOM = 9

TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
COUNTRIES = (
    "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
    "ne_10m_admin_0_countries.geojson"
)

# --- Ručně určené, přibližné úseky historických hranic [šířka, délka] -----------------

# Hranice Čech a Moravy od rakouského pomezí po Králický Sněžník.
BOHEMIA_MORAVIA = [
    (48.94, 15.29), (48.985, 15.29), (49.03, 15.28), (49.12, 15.30), (49.19, 15.33), (49.27, 15.35),
    (49.33, 15.36), (49.40, 15.48), (49.45, 15.56), (49.46, 15.66), (49.50, 15.77),
    (49.55, 15.82), (49.60, 15.89), (49.66, 15.97), (49.68, 16.12), (49.66, 16.24),
    (49.68, 16.34), (49.75, 16.40), (49.83, 16.45), (49.86, 16.55), (49.90, 16.66),
    (49.97, 16.72), (50.05, 16.74), (50.12, 16.79), (50.207, 16.848), (50.25, 16.86),
]
# Vnější hranice Kladska od Králického Sněžníku po Broumovsko.
KLADSKO = [
    (50.207, 16.848), (50.24, 16.96), (50.31, 17.01), (50.41, 16.93), (50.47, 16.82),
    (50.52, 16.74), (50.58, 16.64), (50.63, 16.52), (50.66, 16.42),
]
# Žitavsko (severní okraj), napojuje se na dnešní českou hranici.
ZITAVSKO = [
    (50.90, 14.62), (50.955, 14.70), (50.985, 14.82), (50.985, 14.93), (50.93, 15.00),
]
# Východní okraj Chebska uvnitř dnešních českých hranic.
CHEBSKO = [
    (50.40, 12.47), (50.27, 12.47), (50.19, 12.52), (50.12, 12.55), (50.04, 12.57),
    (49.97, 12.56), (49.85, 12.50),
]

RIVERS = {
    1: ["Labe", "Vltava", "Elbe", "Labe / Elbe"],
    2: ["Ohře", "Eger", "Berounka", "Sázava", "Otava", "Lužnice", "Jizera", "Nysa Kłodzka",
        "Orlice", "Mže", "Lužnice / Lainsitz", "Lainsitz"],
    3: ["Malše", "Maltsch", "Chrudimka", "Loučná", "Doubrava", "Bílina", "Radbuza", "Úhlava",
        "Úslava", "Úpa", "Metuje", "Ploučnice", "Nežárka", "Cidlina", "Volyňka", "Želivka",
        "Teplá", "Střela", "Mrlina", "Tichá Orlice", "Divoká Orlice", "Dzika Orlica",
        "Divoká Orlice / Dzika Orlica", "Blanice", "Blanice (Vodňanská)", "Lužická Nisa",
        "Lausitzer Neiße / Nysa Łużycka", "Teplá Vltava", "Hejlovka", "Malé Labe"],
}


def fetch(url: str, name: str, data: bytes | None = None) -> bytes:
    path = WORK / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(url, data, UA), timeout=180) as r:
            path.write_bytes(r.read())
    return path.read_bytes()


def to_px(lat: float, lon: float) -> tuple[float, float]:
    n = 256 * 2**ZOOM
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return (lon + 180) / 360 * n, y


def elevation() -> np.ndarray:
    x0, y0 = to_px(N, W)
    x1, y1 = to_px(S, E)
    xs, ys = range(int(x0 // 256), int(x1 // 256) + 1), range(int(y0 // 256), int(y1 // 256) + 1)

    def tile(xy):
        raw = fetch(TILES.format(z=ZOOM, x=xy[0], y=xy[1]), f"dem/{ZOOM}-{xy[0]}-{xy[1]}.png")
        a = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB"), dtype=np.float32)
        return xy, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

    big = np.zeros((len(ys) * 256, len(xs) * 256), np.float32)
    with ThreadPoolExecutor(8) as pool:
        for (x, y), a in pool.map(tile, [(x, y) for x in xs for y in ys]):
            r, c = (y - ys[0]) * 256, (x - xs[0]) * 256
            big[r : r + 256, c : c + 256] = a
    ox, oy = round(x0 - xs[0] * 256), round(y0 - ys[0] * 256)
    return big[oy : oy + round(y1 - y0), ox : ox + round(x1 - x0)]


def relief(dem: np.ndarray) -> Image.Image:
    """Pergamenový reliéf: hory tmavší a teplejší, nížiny světlé."""
    smooth = dem
    for axis in (0, 1):  # lehké vyhlazení jádrem 1-2-1
        smooth = (np.roll(smooth, 1, axis) + 2 * smooth + np.roll(smooth, -1, axis)) / 4
    metres = 40075016 * math.cos(math.radians((S + N) / 2)) / (256 * 2**ZOOM)
    dy, dx = np.gradient(smooth, metres)
    z = 5.5  # převýšení
    nx, ny, nz = -dx * z, dy * z, 1.0
    norm = np.sqrt(nx**2 + ny**2 + nz**2)
    az, alt = math.radians(315), math.radians(48)
    light = (nx * math.sin(az) + ny * math.cos(az)) * math.cos(alt) + nz * math.sin(alt)
    shade = np.clip(light / norm / math.sin(alt), 0.35, 1.35)

    stops = np.array([100, 250, 450, 700, 1000, 1600], np.float32)
    colors = np.array([
        [240, 228, 198], [237, 222, 187], [229, 209, 168], [214, 188, 144],
        [196, 166, 122], [178, 146, 106],
    ], np.float32)
    base = np.stack([np.interp(smooth, stops, colors[:, i]) for i in range(3)], -1)
    out = base * (0.45 + 0.55 * shade[..., None])
    # Jemná skvrnitost pergamenu.
    rng = np.random.default_rng(1310)
    blot = rng.normal(0, 1, (dem.shape[0] // 60 + 2, dem.shape[1] // 60 + 2)).astype(np.float32)
    blot = np.asarray(Image.fromarray(blot).resize((dem.shape[1], dem.shape[0]), Image.BICUBIC))
    out *= 1 + blot[..., None] * 0.012
    # Okraje přecházejí do barvy pozadí mapy (#map ve style.css), aby podklad nekončil hranou.
    h, w = dem.shape
    edge = np.minimum.outer(np.minimum(np.arange(h), np.arange(h)[::-1]), np.full(w, 1e9))
    edge = np.minimum(edge, np.minimum(np.arange(w), np.arange(w)[::-1])[None, :])
    fade = np.clip(edge / 260, 0, 1)
    fade = (fade * fade * (3 - 2 * fade))[..., None]
    out = out * fade + np.array([240, 228, 198], np.float32) * (1 - fade)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def rivers() -> list[dict]:
    names = "|".join(sorted({n.split(" ")[0] for v in RIVERS.values() for n in v}))
    query = (
        '[out:json][timeout:120];relation["type"="waterway"]["waterway"="river"]'
        f'["name"~"{names}"]({S + .5},{W + .7},{N - .4},{E - 1});'
        f'way(r:"main_stream")({S + .3},{W + .5},{N - .2},{E - .7});out tags geom;'
    )
    body = urllib.parse.urlencode({"data": query}).encode()
    data = json.loads(fetch("https://overpass-api.de/api/interpreter", "rivers.json", body))
    # Lužnice nemá v OSM relaci toku, její úseky se berou přímo.
    extra = '[out:json][timeout:60];way["waterway"="river"]["name"~"Lužnice|Lainsitz"]' \
            "(48.6,14.2,49.5,15.1);out tags geom;"
    body = urllib.parse.urlencode({"data": extra}).encode()
    more = json.loads(fetch("https://overpass-api.de/api/interpreter", "rivers-extra.json", body))
    data["elements"] += more["elements"]
    rank = {n: r for r, v in RIVERS.items() for n in v}
    groups: dict[str, list] = {}
    for e in data["elements"]:
        name = e.get("tags", {}).get("name")
        if e["type"] == "way" and name in rank and len(e["geometry"]) > 1:
            groups.setdefault(name, []).append([(p["lon"], p["lat"]) for p in e["geometry"]])
    out = []
    for name, lines in groups.items():
        merged = linemerge(MultiLineString(lines)) if len(lines) > 1 else LineString(lines[0])
        parts = list(merged.geoms) if merged.geom_type == "MultiLineString" else [merged]
        simple = [p.simplify(0.0012) for p in parts if p.length > 0.01]
        if simple:
            out.append({
                "name": name.split(" / ")[0],
                "rank": rank[name],
                "lines": [[[round(y, 4), round(x, 4)] for x, y in p.coords] for p in simple],
            })
    return sorted(out, key=lambda r: (r["rank"], r["name"]))


def borders() -> dict:
    countries = json.loads(fetch(COUNTRIES, "countries.json"))
    cz = next(f for f in countries["features"] if f["properties"]["ADM0_A3"] == "CZE")
    cz = shape(cz["geometry"])
    cz = max(cz.geoms, key=lambda g: g.area) if cz.geom_type == "MultiPolygon" else cz
    lonlat = lambda pts: [(lon, lat) for lat, lon in pts]

    def cut(poly, pts, keep):
        """Rozdělí polygon lomenou čarou (konce protáhne ven) a vrátí část s daným bodem."""
        line = lonlat(pts)
        ends = []
        for a, b in ((line[1], line[0]), (line[-2], line[-1])):
            d = math.dist(a, b)
            ends.append((b[0] + (b[0] - a[0]) / d * 0.05, b[1] + (b[1] - a[1]) / d * 0.05))
        pieces = split(poly, LineString([ends[0], *line, ends[1]])).geoms
        return unary_union([g for g in pieces if g.distance(Point(keep[1], keep[0])) == 0])

    def bulge(pts):
        """Území vně dnešní hranice: čára doplněná kusem hranice mezi jejími konci."""
        line = lonlat(pts)
        ring = cz.exterior
        a, b = ring.project(Point(line[0])), ring.project(Point(line[-1]))
        step = (a - b) % ring.length  # od konce čáry zpět k začátku, kratší cestou
        if step > ring.length / 2:
            step -= ring.length
        back = [ring.interpolate((b + step * i / 400) % ring.length) for i in range(401)]
        pts_one = [(p.x, p.y) for p in back]
        return Polygon(line + pts_one).buffer(0)

    bohemia = cut(cz, BOHEMIA_MORAVIA, (50.0, 14.4))
    full = unary_union([bohemia, bulge(KLADSKO), bulge(ZITAVSKO)]).buffer(0.004).buffer(-0.004)
    full = max(full.geoms, key=lambda g: g.area) if full.geom_type == "MultiPolygon" else full
    core = cut(full, CHEBSKO, (50.0, 14.4))
    core = max(core.geoms, key=lambda g: g.area) if core.geom_type == "MultiPolygon" else core
    ring = lambda g: [[round(y, 4), round(x, 4)] for x, y in g.simplify(0.004).exterior.coords]
    return {
        "note": "Přibližné hranice. Dnešní státní hranice (Natural Earth) doplněná ručně "
                "určenými body historických hranic Čech, Kladska, Žitavska a Chebska.",
        "bounds": [[S, W], [N, E]],
        "regions": [
            {"id": "cechy-bez-chebska", "to": 1321, "ring": ring(core)},
            {"id": "cechy-s-chebskem", "from": 1322, "ring": ring(full)},
        ],
    }


def dump(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(path.relative_to(ROOT), path.stat().st_size // 1024, "kB")


if __name__ == "__main__":
    WORK.mkdir(parents=True, exist_ok=True)
    img = relief(elevation())
    target = ROOT / "public/basemap/relief.webp"
    target.parent.mkdir(parents=True, exist_ok=True)
    img.save(target, "WEBP", quality=52, method=6)
    print(target.relative_to(ROOT), img.size, target.stat().st_size // 1024, "kB")
    dump(ROOT / "data/geo/borders.json", borders())
    dump(ROOT / "data/geo/rivers.json", rivers())
