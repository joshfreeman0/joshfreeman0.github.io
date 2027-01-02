#!/usr/bin/env python3
"""Build /new/search-index.json from public HTML pages in this repo."""

from __future__ import annotations

import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(__file__).resolve().parents[1] / "simple-search-index.json"
OUT_NEW = Path(__file__).resolve().parent / "search-index.json"

SKIP_DIRS = {
    ".git",
    "node_modules",
    "tools",
    "scripts",
    "lib",
    "models",
    "w3d",
    "vr-staging",
}
SKIP_PAGES = {"404.html", "shop.html", "venonis/index.html", "new/index.html"}
SKIP_PREFIXES = ("art/vr/w3d/", "vr/lib/", "vr/models/")

GOV_RE = re.compile(
    r"/us/|love[\s-]*government|technate|dc-vr|governance",
    re.I,
)


class TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._skip = 0
        self.parts: list[str] = []
        self.title = ""
        self.description = ""
        self.robots = ""
        self._in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        ad = {k.lower(): (v or "") for k, v in attrs}
        if tag in {"script", "style", "svg", "noscript"}:
            self._skip += 1
        if tag == "title" and not self.title:
            self._in_title = True
        if tag == "meta":
            name = ad.get("name", "").lower()
            content = ad.get("content", "")
            if name == "description" and not self.description:
                self.description = content
            if name == "robots":
                self.robots = content

    def handle_endtag(self, tag: str) -> None:
        if tag in {"script", "style", "svg", "noscript"} and self._skip:
            self._skip -= 1
        if tag == "title":
            self._in_title = False

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data
        elif not self._skip:
            self.parts.append(data)


def clip(text: str, n: int = 180) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= n:
        return text
    cut = text[:n]
    return cut[: max(cut.rfind(" "), n - 24)].strip() + "…"


def url_for(rel: str) -> str:
    url = "/" + rel.replace("\\", "/")
    if url.endswith("/index.html"):
        url = url[: -len("index.html")]
    return url


def walk_html() -> list[Path]:
    pages: list[Path] = []
    for path in ROOT.rglob("*.html"):
        rel = path.relative_to(ROOT).as_posix()
        if any(part in SKIP_DIRS or part.startswith(".") for part in path.relative_to(ROOT).parts[:-1]):
            continue
        if rel in SKIP_PAGES or rel.startswith(SKIP_PREFIXES):
            continue
        pages.append(path)
    return sorted(pages)


def parse(path: Path) -> TextExtractor:
    parser = TextExtractor()
    parser.feed(path.read_text(encoding="utf-8", errors="replace"))
    parser.close()
    return parser


def add_pdfs(entries: list[dict[str, str]]) -> None:
    for path in sorted(ROOT.rglob("*.pdf")):
        rel = path.relative_to(ROOT).as_posix()
        if rel.startswith("venonis/") or GOV_RE.search(rel):
            continue
        title = path.stem.replace("-", " ")
        entries.append(
            {
                "title": title + " (PDF)",
                "url": "/" + rel,
                "excerpt": "Downloadable PDF on joshfreeman.org.",
                "keywords": title.lower(),
            }
        )


def main() -> None:
    entries: list[dict[str, str]] = []
    seen: set[str] = set()

    extras = [
        {
            "title": "Home — joshfreeman.org",
            "url": "/",
            "excerpt": "Simple index of projects, worlds, shop, music, and contact.",
            "keywords": "home homepage josh freeman index",
        },
        {
            "title": "Classic site",
            "url": "/classic/",
            "excerpt": "The previous joshfreeman.org homepage, kept as an archive.",
            "keywords": "classic homepage archive old site",
        },
        {
            "title": "Wampum World",
            "url": "https://wampumworld.com",
            "excerpt": "Quahog wampum jewelry and craft in Massachusetts.",
            "keywords": "wampum world jewelry shop",
        },
        {
            "title": "Mistle sign-up",
            "url": "https://mistle.apps.grok.bot/sign-up",
            "excerpt": "Join Mistle, a shared memory book.",
            "keywords": "mistle sign up memory book",
        },
        {
            "title": "Tesseract Program podcast",
            "url": "https://tesseractprogram.pages.dev/",
            "excerpt": "Long-form UFO/UAP interviews.",
            "keywords": "tesseract podcast ufo uap",
        },
        {
            "title": "Contact Josh Freeman",
            "url": "mailto:josh@joshfreeman.org",
            "excerpt": "Email Josh Freeman.",
            "keywords": "contact email josh",
        },
    ]
    for extra in extras:
        entries.append(extra)
        seen.add(extra["url"])

    for path in walk_html():
        rel = path.relative_to(ROOT).as_posix()
        parsed = parse(path)
        url = url_for(rel)
        blob = " ".join([parsed.title, parsed.description, url, rel])
        if GOV_RE.search(blob):
            continue
        title = re.sub(r"\s+", " ", parsed.title).strip() or url
        excerpt = clip(parsed.description or " ".join(parsed.parts))
        body = clip(" ".join(parsed.parts), 400)
        if url in seen:
            continue
        seen.add(url)
        entries.append(
            {
                "title": title,
                "url": url,
                "excerpt": excerpt,
                "keywords": clip(body, 240).lower(),
            }
        )

    add_pdfs(entries)
    entries.sort(key=lambda e: (e["url"].startswith("http") or e["url"].startswith("mailto"), e["url"]))
    payload = json.dumps(entries, ensure_ascii=False, indent=0) + "\n"
    OUT.write_text(payload, encoding="utf-8")
    OUT_NEW.write_text(payload, encoding="utf-8")
    print(f"Wrote {len(entries)} entries to {OUT.relative_to(ROOT)}")
    print(f"Wrote {len(entries)} entries to {OUT_NEW.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
