"""Regenerate Android artwork. Requires Pillow (python -m pip install Pillow)."""

from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
BG = (11, 16, 32)
SOURCE = Image.open(ROOT / "public/zenex-study-logo.png").convert("RGBA")


def logo(size, transparent=False):
    image = SOURCE.copy()
    red, green, blue = image.convert("RGB").split()
    nonblack = ImageChops.lighter(ImageChops.lighter(red, green), blue)
    image.putalpha(nonblack)
    image.thumbnail((size, size), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0) if transparent else (*BG, 255))
    canvas.alpha_composite(image, ((size - image.width) // 2, (size - image.height) // 2))
    return canvas


for density, icon_px, fg_px in [("mdpi", 48, 108), ("hdpi", 72, 162), ("xhdpi", 96, 216), ("xxhdpi", 144, 324), ("xxxhdpi", 192, 432)]:
    folder = RES / f"mipmap-{density}"
    for name in ("ic_launcher.png", "ic_launcher_round.png"):
        icon = logo(icon_px)
        if "round" in name:
            circle = Image.new("L", (icon_px, icon_px), 0)
            ImageDraw.Draw(circle).ellipse((0, 0, icon_px - 1, icon_px - 1), fill=255)
            icon.putalpha(circle)
        icon.save(folder / name)
    logo(round(fg_px * 0.74), transparent=True).resize((fg_px, fg_px), Image.Resampling.LANCZOS).save(folder / "ic_launcher_foreground.png")

for path in RES.rglob("splash.png"):
    width, height = Image.open(path).size
    canvas = Image.new("RGBA", (width, height), (*BG, 255))
    size = max(64, round(min(width, height) * 0.24))
    canvas.alpha_composite(logo(size, transparent=True), ((width - size) // 2, (height - size) // 2))
    canvas.convert("RGB").save(path, optimize=True)
