#!/usr/bin/env python3
"""Build the self-contained 2027 New Year H5.

- Collects every CJK / punctuation character used in src/index.html
- Fetches tiny WOFF2 subsets from Google Fonts for those exact characters
- Embeds fonts + a generated paper-grain texture into index.html
"""
from __future__ import annotations

import base64
import hashlib
import random
import re
import struct
import zlib
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src" / "index.html"
OUT = ROOT / "index.html"
FONT_DIR = ROOT / "src" / "fonts"
UA = (
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) "
    "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
)
FONT_SPECS = [
    ("Ma Shan Zheng", "Ma+Shan+Zheng", None, "ma-shan-zheng"),
    ("Noto Serif SC", "Noto+Serif+SC", "500", "noto-serif-sc"),
    ("Cormorant Garamond", "Cormorant+Garamond", "500", "cormorant-garamond"),
]


def http_get(url: str, timeout: int = 30) -> bytes:
    resp = requests.get(url, headers={"User-Agent": UA}, timeout=timeout)
    resp.raise_for_status()
    return resp.content


def used_text(html: str) -> str:
    chars = set(re.findall(r"[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]", html))
    chars.update("TA2027")
    return "".join(sorted(chars))


def png_chunk(kind: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)


def paper_noise_png(size: int = 128) -> bytes:
    rng = random.Random(2027)
    rows = []
    for _ in range(size):
        row = bytearray([0])
        for _ in range(size):
            base = rng.randint(96, 176)
            alpha = rng.randint(0, 22)
            row.extend((base, base - rng.randint(0, 8), base - rng.randint(6, 18), alpha))
        rows.append(bytes(row))
    raw = zlib.compress(b"".join(rows), 9)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + png_chunk(b"IHDR", ihdr) + png_chunk(b"IDAT", raw) + png_chunk(b"IEND", b"")


def fetch_font_css(family_css: str, weight: str | None, text: str) -> str:
    family = family_css.replace("+", " ") + (f":wght@{weight}" if weight else "")
    resp = requests.get(
        "https://fonts.googleapis.com/css2",
        params={"family": family, "text": text},
        headers={"User-Agent": UA},
        timeout=30,
    )
    resp.raise_for_status()
    return resp.text


def embed_fonts(html: str) -> tuple[str, list[str]]:
    FONT_DIR.mkdir(parents=True, exist_ok=True)
    text = used_text(html)
    css_parts = []
    report = []
    for family, family_css, weight, slug in FONT_SPECS:
        css = fetch_font_css(family_css, weight, text if family != "Cormorant Garamond" else "2027")
        blocks = re.findall(r"@font-face\s*\{.*?\}", css, flags=re.S)
        if not blocks:
            raise RuntimeError(f"No @font-face blocks for {family}: {css[:300]}")
        embedded_blocks = []
        for i, block in enumerate(blocks):
            m = re.search(r"url\((https://[^)]+)\)\s*format\(['\"]woff2['\"]\)", block)
            if not m:
                raise RuntimeError(f"No woff2 URL for {family}: {block[:300]}")
            url = m.group(1)
            digest = hashlib.sha1(url.encode()).hexdigest()[:10]
            cache = FONT_DIR / f"{slug}-{digest}.woff2"
            if cache.exists():
                data = cache.read_bytes()
            else:
                data = http_get(url)
                cache.write_bytes(data)
            data_uri = "data:font/woff2;base64," + base64.b64encode(data).decode("ascii")
            embedded_blocks.append(block.replace(url, data_uri))
            report.append(f"{family}: {len(data) / 1024:.1f} KB ({len(blocks)} block{'s' if len(blocks) > 1 else ''})")
        css_parts.extend(embedded_blocks)
    return "\n".join(css_parts), report


def main() -> None:
    html = SRC.read_text(encoding="utf-8")
    fonts_css, font_report = embed_fonts(html)
    html = html.replace("/*__FONTS__*/", fonts_css)
    noise = paper_noise_png()
    noise_uri = "data:image/png;base64," + base64.b64encode(noise).decode("ascii")
    html = html.replace("__PAPER_NOISE__", noise_uri)
    if "__" in re.sub(r"data:[^\"')]+", "", html):
        leftovers = sorted(set(re.findall(r"__[A-Z_]+__", html)))
        if leftovers:
            raise RuntimeError(f"Unreplaced placeholders: {leftovers}")
    OUT.write_text(html, encoding="utf-8")
    print("Built:", OUT)
    print("Size:", f"{OUT.stat().st_size / 1024:.1f} KB")
    print("Paper grain:", f"{len(noise) / 1024:.1f} KB")
    for line in font_report:
        print("Font:", line)


if __name__ == "__main__":
    main()
