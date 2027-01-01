"""Generate the Listen Lite icon set (rounded gradient tile + play glyph)."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
ASSETS = ROOT / "electron" / "assets"

CANVAS = 512
RADIUS = 116
START = np.array([124, 92, 255], dtype=float)  # #7C5CFF
END = np.array([34, 211, 238], dtype=float)  # #22D3EE


def gradient(size: int) -> Image.Image:
    y, x = np.mgrid[0:size, 0:size]
    t = np.clip((x + y) / (2 * (size - 1)), 0.0, 1.0) ** 0.9
    rgb = START[None, None, :] * (1 - t[:, :, None]) + END[None, None, :] * t[:, :, None]
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    return Image.fromarray(rgb, mode="RGB").convert("RGBA")


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def build_icon() -> Image.Image:
    base = gradient(CANVAS)

    # Rounded play triangle: slightly grown triangle, blurred then thresholded so
    # the corners come out soft at every size.
    triangle = Image.new("L", (CANVAS, CANVAS), 0)
    tdraw = ImageDraw.Draw(triangle)
    points = [(198, 137), (198, 375), (398, 256)]
    tdraw.polygon(points, fill=255)
    triangle = triangle.filter(ImageFilter.GaussianBlur(13))
    triangle = triangle.point(lambda value: 255 if value > 132 else 0)

    glyph = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    glyph.putalpha(triangle)
    glyph_rgb = Image.new("RGBA", (CANVAS, CANVAS), (255, 255, 255, 255))
    glyph.paste(glyph_rgb, (0, 0), triangle)
    base = Image.alpha_composite(base, glyph)

    mask = rounded_mask(CANVAS, RADIUS)
    base.putalpha(mask)
    return base


def main() -> None:
    icon = build_icon()
    BUILD.mkdir(parents=True, exist_ok=True)
    ASSETS.mkdir(parents=True, exist_ok=True)

    icon.resize((512, 512), Image.LANCZOS).save(BUILD / "icon.png")
    icon.resize((512, 512), Image.LANCZOS).save(ASSETS / "icon.png")
    icon.resize((32, 32), Image.LANCZOS).save(ASSETS / "icon_32.png")
    icon.resize((16, 16), Image.LANCZOS).save(ASSETS / "icon_16.png")

    icon.save(
        BUILD / "icon.ico",
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    print("wrote", BUILD / "icon.ico")
    print("wrote", ASSETS / "icon.png")


if __name__ == "__main__":
    main()
