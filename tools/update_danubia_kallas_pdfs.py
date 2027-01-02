#!/usr/bin/env python3
"""Add the Kaja Kallas defense concept to the Danubia PDFs.

The Master Plan was printed from HTML with Headless Chrome. The One-Page
Summary and Charter were built with WeasyPrint. Original HTML sources are
not in the repo, so this script faithfully updates the existing PDFs in
place: it keeps every earlier page and adds the concept note in the same
visual language.
"""
from __future__ import annotations

import os
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parents[1]
FONT_DIR = Path(os.environ.get("DANUBIA_FONT_DIR", "/tmp/danubia-fonts/full"))

NAVY = (19 / 255, 41 / 255, 75 / 255)
CRIMSON = (158 / 255, 27 / 255, 50 / 255)
GOLD = (197 / 255, 155 / 255, 39 / 255)
INK = (27 / 255, 37 / 255, 51 / 255)
MUTED = (78 / 255, 93 / 255, 112 / 255)
IVORY = (250 / 255, 248 / 255, 243 / 255)
WHITE = (1, 1, 1)

KALLAS_BODY = (
    "Concept proposal, not a current appointment. Kaja Kallas is High Representative "
    "of the Union for Foreign Affairs and Security Policy and Vice-President of the "
    "European Commission, and former Prime Minister of Estonia (2021–2024). In this "
    "Danubia concept she is the civilian political counterpart for the Unified Defense "
    "Force at the Danube Defense HQ. Her real office conducts the EU Common Security "
    "and Defence Policy, chairs the Foreign Affairs Council, and heads the European "
    "Defence Agency. Sources: European Commission and EEAS, January 2027."
)


def font(name: str) -> str:
    path = FONT_DIR / name
    if not path.exists():
        raise SystemExit(f"Missing font: {path}")
    return str(path)


def draw_concept_box(page: pymupdf.Page, rect: pymupdf.Rect, title: str, body: str, serif: bool) -> None:
    page.draw_rect(rect, color=GOLD, fill=IVORY, width=1.1)
    page.draw_rect(pymupdf.Rect(rect.x0, rect.y0, rect.x0 + 4.2, rect.y1), color=None, fill=CRIMSON, width=0)
    title_font = font("IBMPlexSerif-Bold.ttf") if serif else font("IBMPlexSans-SemiBold.ttf")
    body_font = font("IBMPlexSerif-Regular.ttf") if serif else font("IBMPlexSans-Regular.ttf")
    page.insert_font(fontname="kallas-title", fontfile=title_font)
    page.insert_font(fontname="kallas-body", fontfile=body_font)
    page.insert_textbox(
        pymupdf.Rect(rect.x0 + 12, rect.y0 + 8, rect.x1 - 10, rect.y0 + 24),
        title,
        fontname="kallas-title",
        fontsize=8.6,
        color=NAVY,
        align=pymupdf.TEXT_ALIGN_LEFT,
    )
    page.insert_textbox(
        pymupdf.Rect(rect.x0 + 12, rect.y0 + 24, rect.x1 - 10, rect.y1 - 8),
        body,
        fontname="kallas-body",
        fontsize=8.15,
        color=INK,
        align=pymupdf.TEXT_ALIGN_LEFT,
    )


def update_master() -> None:
    path = ROOT / "danubia" / "Danubia-Master-Plan.pdf"
    doc = pymupdf.open(path)
    page = doc[25]
    if "Kaja Kallas" in page.get_text():
        print("Master Plan already contains Kallas")
    else:
        draw_concept_box(
            page,
            pymupdf.Rect(42, 586, 553, 708),
            "Article IV · Concept proposal — Kaja Kallas, civilian defense liaison",
            KALLAS_BODY,
            serif=True,
        )
        tmp = path.with_suffix(".tmp.pdf")
        doc.save(tmp, garbage=4, deflate=True)
        tmp.replace(path)
    doc.close()
    print("updated", path)


def wrap_text(text: str, fontfile: str, size: float, width: float) -> list[str]:
    face = pymupdf.Font(fontfile=fontfile)
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = word if not current else current + " " + word
        if face.text_length(trial, size) <= width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def update_one_page() -> None:
    path = ROOT / "danubia" / "Danubia-One-Page-Summary.pdf"
    doc = pymupdf.open(path)
    page = doc[0]
    if "Kaja Kallas" in page.get_text():
        print("One-Page Summary already contains Kallas")
        doc.close()
        return

    # Keep the gold section header; redraw the urban-plan copy more tightly
    # so the defense concept fits without dropping earlier bullets.
    page.draw_rect(pymupdf.Rect(18.2, 224.8, 257.8, 392.4), color=None, fill=WHITE, width=0)

    sans = font("IBMPlexSans-Regular.ttf")
    sans_bold = font("IBMPlexSans-SemiBold.ttf")
    page.insert_font(fontname="op-sans", fontfile=sans)
    page.insert_font(fontname="op-sans-bold", fontfile=sans_bold)

    bullets = [
        ("Parliamentary Triangle:", " Tri-Border Obelisk on the 4.4 km Grand European Mall; European Parliament (rotunda, Senate & House hemicycles) on +9 m Capitol Island; Executive Palace (N); Supreme Court (S); 5-sided Defense HQ overlooking the Naval Basin."),
        ("Classical Baroque Code (Zero Steel & Glass):", " Coursed Danube limestone, warm granite ashlar, Corinthian/Ionic colonnades, gilded pediments, French slate mansard & copper-domed palace roofs, and ceremonial state ballrooms (in the classical tradition of the new White House State Ballroom); modern steel-and-glass towers are strictly prohibited."),
        ("The Danube Bastion:", " monumental Central European riverfront stonework on the +6 m plinth overlooking Federal Harbor (L1) and Naval Basin (L2) — coursed Danube limestone & granite ashlar battered walls, vaulted arched watergate, 7-bay stone loggia, river steps, balustrades, bronze lanterns, and linden promenade to Capitol Island."),
        ("Quarters:", " Diplomatic Rotunda & 8 Embassy Pavilions (NW), ECB Twin Classical Palaces & Mint (SW), Cultural Quarter — Royal Opera, Library of Europe, Federal University of Europe (SE), Euro-Rail Hub & Innovation District (N)."),
        ("Four Garden Wards", " (N, E, S, W) framed by a greenbelt, Southern Agricultural Park, and Clean Energy Park."),
        ("Civic avenues:", " N–S Meridian Avenue, E–W Continental Boulevard, L'Enfant Diagonal Avenues A & B, and the Federal Ring Road."),
        ("Waterways:", " Inner Water Ring, 3.2 km Reflecting Basin, 280 m Federal Grand Canal, Harbor Lock L1, Naval Basin Lock L2, South Basin, and 11 named bridges."),
        ("Transit:", " 12-track Central Euro-Rail Terminal (300 km/h) — ~10–12 min Bratislava, ~25 min Vienna, ~90 min Budapest; zero-emission Federal Tram Loop; river links via the Danube Federal Harbor."),
        ("Unified Defense (concept):", " Kaja Kallas, EU High Representative for Foreign Affairs and Security Policy and Commission Vice-President, former Prime Minister of Estonia, is proposed as civilian political counterpart at the Danube Defense HQ. Not a current appointment."),
    ]

    x_bullet = 28.3
    x_text = 33.6
    width = 218.5
    size = 4.95
    leading = 5.72
    y = 227.6
    face_bold = pymupdf.Font(fontfile=sans_bold)
    face = pymupdf.Font(fontfile=sans)

    for label, rest in bullets:
        page.insert_text((x_bullet, y + 4.3), "•", fontname="op-sans", fontsize=size, color=INK)
        # First line: bold label + start of rest
        first = label + rest
        # Manual wrap that keeps the label bold on the first line.
        words = rest.split()
        line1_rest = ""
        remaining: list[str] = []
        for i, word in enumerate(words):
            trial = (line1_rest + " " + word).strip()
            label_w = face_bold.text_length(label, size)
            if label_w + face.text_length(" " + trial, size) <= width:
                line1_rest = trial
            else:
                remaining = words[i:]
                break
        page.insert_text((x_text, y + 4.3), label, fontname="op-sans-bold", fontsize=size, color=INK)
        label_w = face_bold.text_length(label, size)
        if line1_rest:
            page.insert_text((x_text + label_w, y + 4.3), " " + line1_rest, fontname="op-sans", fontsize=size, color=INK)
        y += leading
        if remaining:
            for line in wrap_text(" ".join(remaining), sans, size, width):
                page.insert_text((x_text, y + 4.3), line, fontname="op-sans", fontsize=size, color=INK)
                y += leading
        y += 0.72

    if y > 392.2:
        raise SystemExit(f"One-page urban column overflowed: y={y:.1f}")

    tmp = path.with_suffix(".tmp.pdf")
    doc.save(tmp, garbage=4, deflate=True)
    tmp.replace(path)
    doc.close()
    print("updated", path, "urban end y", round(y, 1))


def update_charter() -> None:
    path = ROOT / "danubia" / "Danubia-Charter-and-Plan.pdf"
    if not path.exists():
        return
    doc = pymupdf.open(path)
    page = doc[9]
    if "Kaja Kallas" in page.get_text():
        print("Charter already contains Kallas")
        doc.close()
        return
    draw_concept_box(
        page,
        pymupdf.Rect(36, 590, 559, 712),
        "Article IV · Concept proposal — Kaja Kallas, civilian defense liaison",
        KALLAS_BODY,
        serif=False,
    )
    tmp = path.with_suffix(".tmp.pdf")
    doc.save(tmp, garbage=4, deflate=True)
    tmp.replace(path)
    doc.close()
    print("updated", path)


if __name__ == "__main__":
    update_master()
    update_one_page()
    update_charter()
