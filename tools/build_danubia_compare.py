#!/usr/bin/env python3
"""Build aligned Today / Proposed 2D plates for the Danubia comparison slider.

The satellite tiles are north-up local equirectangular grids centred on
48.0067° N, 17.1605° E (see vr/danubia-real-ground.js):
  danubia-eox-core.jpg   22 × 22 km
  danubia-eox-outer.jpg  62 × 62 km
"""

from __future__ import annotations

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
CORE_PATH = ROOT / "vr" / "realism-assets" / "danubia-eox-core.jpg"
OUTER_PATH = ROOT / "vr" / "realism-assets" / "danubia-eox-outer.jpg"
GEO_PATH = ROOT / "vr" / "danubia-geo.json"
OUT_DIR = ROOT / "danubia" / "assets"

SIZE = 1400
HALF_KM = 16.0  # 32 × 32 km frame: full diamond plus the tri-border towns
OUTER_HALF_KM = 31.0
CORE_HALF_KM = 11.0

NAVY = (19, 41, 75, 230)
GOLD = (197, 155, 39, 255)
GOLD_SOFT = (229, 201, 123, 255)
CRIMSON = (158, 27, 50, 255)
IVORY = (250, 248, 243, 255)
WHITE = (255, 255, 255, 255)

DISTRICT_FILL = {
    "Grand European Mall Park": (197, 155, 39, 70),
    "Embassy Row & Diplomatic Quarter": (30, 90, 150, 78),
    "Financial & European Central Bank District": (158, 27, 50, 70),
    "Cultural, Museum & Federal University Quarter": (90, 70, 140, 72),
    "Central Euro-Rail Hub & Innovation District": (40, 110, 90, 72),
    "North Garden Ward (Bratislava Gateway Residential)": (70, 130, 70, 62),
    "West Garden Ward (Vienna Gateway Residential)": (70, 130, 70, 62),
    "South Garden Ward (Hungary Gateway Residential)": (70, 130, 70, 62),
    "East Garden Ward (Danube Promenade Residential)": (70, 130, 70, 62),
    "Southern Agricultural Park & Urban Food Belt": (150, 140, 60, 58),
    "Clean Energy Park & Ecological Reserve (SW Greenbelt)": (40, 120, 80, 58),
    "Danube Northeast Ecological Reserve (East of Bypass)": (40, 120, 80, 58),
}


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    path = Path("/usr/share/fonts/truetype/dejavu") / name
    return ImageFont.truetype(str(path), size)


def km_to_px(kx: float, ky: float) -> tuple[float, float]:
    scale = SIZE / (2 * HALF_KM)
    return (HALF_KM + kx) * scale, (HALF_KM - ky) * scale


def crop_source(src: Image.Image, src_half_km: float) -> Image.Image:
    """Crop a centred square covering ±HALF_KM from a larger north-up tile."""
    w, h = src.size
    frac = HALF_KM / src_half_km
    left = (1 - frac) * w / 2
    top = (1 - frac) * h / 2
    right = w - left
    bottom = h - top
    return src.crop((left, top, right, bottom)).resize((SIZE, SIZE), Image.Resampling.LANCZOS)


def compose_base() -> Image.Image:
    outer = Image.open(OUTER_PATH).convert("RGB")
    core = Image.open(CORE_PATH).convert("RGB")
    canvas = crop_source(outer, OUTER_HALF_KM)
    # Core covers ±11 km; paste the full tile into the centre of the ±16 km frame.
    core_px = int(round(SIZE * (CORE_HALF_KM / HALF_KM)))
    core_scaled = core.resize((core_px, core_px), Image.Resampling.LANCZOS)
    offset = (SIZE - core_px) // 2
    mask = Image.new("L", (core_px, core_px), 0)
    feather = max(22, core_px // 24)
    ImageDraw.Draw(mask).rectangle(
        (feather, feather, core_px - 1 - feather, core_px - 1 - feather),
        fill=255,
    )
    mask = mask.filter(ImageFilter.GaussianBlur(feather / 2))
    canvas.paste(core_scaled, (offset, offset), mask)
    canvas = ImageEnhance.Color(canvas).enhance(1.08)
    canvas = ImageEnhance.Contrast(canvas).enhance(1.06)
    return canvas.convert("RGBA")


def text_size(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont) -> tuple[int, int]:
    box = draw.textbbox((0, 0), text, font=fnt)
    return box[2] - box[0], box[3] - box[1]


def label(
    draw: ImageDraw.ImageDraw,
    xy: tuple[float, float],
    text: str,
    *,
    fill=WHITE,
    bg=NAVY,
    size=22,
    bold=True,
    anchor="mm",
) -> None:
    fnt = font(size, bold=bold)
    tw, th = text_size(draw, text, fnt)
    pad_x, pad_y = 10, 6
    x, y = xy
    if anchor == "mm":
        left, top = x - tw / 2 - pad_x, y - th / 2 - pad_y
    elif anchor == "lm":
        left, top = x, y - th / 2 - pad_y
    else:
        left, top = x - tw / 2 - pad_x, y - th / 2 - pad_y
    right, bottom = left + tw + pad_x * 2, top + th + pad_y * 2
    draw.rounded_rectangle((left, top, right, bottom), radius=8, fill=bg)
    draw.text((left + pad_x, top + pad_y - 1), text, font=fnt, fill=fill)


def draw_today(base: Image.Image) -> Image.Image:
    img = base.copy()
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Soft vignette so labels stay readable without hiding the land.
    vignette = Image.new("L", img.size, 0)
    vdraw = ImageDraw.Draw(vignette)
    vdraw.rectangle((0, 0, SIZE, SIZE), fill=40)
    vdraw.ellipse((-80, -80, SIZE + 80, SIZE + 80), fill=0)
    shade = Image.new("RGBA", img.size, (11, 26, 50, 0))
    shade.putalpha(vignette.filter(ImageFilter.GaussianBlur(28)))
    img = Image.alpha_composite(img, shade)

    cx, cy = km_to_px(0, 0)
    draw.ellipse((cx - 11, cy - 11, cx + 11, cy + 11), fill=CRIMSON, outline=WHITE, width=3)
    draw.ellipse((cx - 22, cy - 22, cx + 22, cy + 22), outline=GOLD, width=3)

    label(draw, (cx, cy - 42), "TRI-BORDER  ·  48.0067° N, 17.1605° E", size=18)
    label(draw, km_to_px(-9.4, 1.2), "AUSTRIA", size=26)
    label(draw, km_to_px(1.6, 12.4), "SLOVAKIA", size=26)
    label(draw, km_to_px(2.4, -12.2), "HUNGARY", size=26)
    label(draw, km_to_px(0.2, 13.6), "BRATISLAVA", size=18, bg=(19, 41, 75, 200))
    label(draw, km_to_px(6.4, 4.6), "DANUBE", size=18, bg=(12, 62, 92, 210))
    label(draw, (SIZE / 2, 36), "TODAY  ·  AUSTRIA–SLOVAKIA–HUNGARY DANUBE TRI-BORDER", size=20, bg=(11, 26, 50, 220))
    label(
        draw,
        (SIZE / 2, SIZE - 34),
        "Real satellite geography  ·  Sentinel-2 / EOX  ·  north up",
        size=16,
        bold=False,
        bg=(11, 26, 50, 200),
    )
    return Image.alpha_composite(img, overlay).convert("RGB")


def poly_px(pts: list[list[float]]) -> list[tuple[float, float]]:
    return [km_to_px(p[0], p[1]) for p in pts]


def draw_proposed(base: Image.Image, geo: dict) -> Image.Image:
    img = ImageEnhance.Brightness(base.convert("RGB")).enhance(0.92).convert("RGBA")
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    for district in geo.get("districts", []):
        fill = DISTRICT_FILL.get(district["name"], (197, 155, 39, 50))
        draw.polygon(poly_px(district["pts"]), fill=fill)

    for water in geo.get("waterways", []):
        if water.get("kind") == "poly":
            draw.polygon(poly_px(water["pts"]), fill=(70, 150, 190, 110))

    for layer in geo.get("plinth", []):
        if "Diamond" in layer["name"]:
            pts = poly_px(layer["pts"])
            draw.polygon(pts, fill=(197, 155, 39, 38))
            draw.line(pts + [pts[0]], fill=GOLD, width=5)
        elif "Civic Plinth" in layer["name"]:
            draw.polygon(poly_px(layer["pts"]), fill=(250, 248, 243, 70), outline=GOLD_SOFT)

    for avenue in geo.get("avenues", []):
        name = avenue.get("name", "")
        if avenue.get("kind") == "line" and ("Meridian" in name or "Continental" in name or "Diagonal" in name):
            draw.line(poly_px(avenue["pts"]), fill=(229, 201, 123, 180), width=2)

    # 64 civic boundary stones, one per kilometre of the 64 km diamond.
    verts = [(0.0, 11.3137), (11.3137, 0.0), (0.0, -11.3137), (-11.3137, 0.0)]
    for i, (x0, y0) in enumerate(verts):
        x1, y1 = verts[(i + 1) % 4]
        for step in range(16):
            t = step / 16
            x = x0 + (x1 - x0) * t
            y = y0 + (y1 - y0) * t
            px, py = km_to_px(x, y)
            draw.ellipse((px - 3.2, py - 3.2, px + 3.2, py + 3.2), fill=GOLD, outline=NAVY)

    cx, cy = km_to_px(0, 0)
    draw.ellipse((cx - 8, cy - 8, cx + 8, cy + 8), fill=CRIMSON, outline=WHITE, width=2)

    landmarks = {
        "Obelisk": (0.0, 0.55),
        "Parliament": (2.85, 0.55),
        "Executive Palace": (0.0, 2.15),
        "Supreme Court": (0.0, -2.15),
        "Euro-Rail": (0.0, 4.35),
        "Danube Bastion": (7.4, 1.9),
        "Garden Wards": (-7.6, 0.2),
    }
    for name, (kx, ky) in landmarks.items():
        label(draw, km_to_px(kx, ky), name, size=15, bg=(19, 41, 75, 210))

    label(draw, (SIZE / 2, 36), "PROPOSED  ·  16 × 16 KM DANUBIA FEDERAL DIAMOND", size=20, bg=(11, 26, 50, 220))
    label(
        draw,
        (SIZE / 2, SIZE - 34),
        "256 km² district  ·  civic core, Garden Wards & 64 boundary stones",
        size=16,
        bold=False,
        bg=(11, 26, 50, 200),
    )
    return Image.alpha_composite(img, overlay).convert("RGB")


def main() -> None:
    geo = json.loads(GEO_PATH.read_text(encoding="utf-8"))
    base = compose_base()
    today = draw_today(base)
    proposed = draw_proposed(base, geo)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    today_path = OUT_DIR / "compare-today.jpg"
    proposed_path = OUT_DIR / "compare-proposed.jpg"
    today.save(today_path, "JPEG", quality=86, optimize=True, progressive=True)
    proposed.save(proposed_path, "JPEG", quality=86, optimize=True, progressive=True)
    print(f"wrote {today_path.relative_to(ROOT)} ({today_path.stat().st_size} bytes)")
    print(f"wrote {proposed_path.relative_to(ROOT)} ({proposed_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
