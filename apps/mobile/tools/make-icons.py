"""
Draws the Fauxweight app icon, Android adaptive icon layers and splash image.

    python3 apps/mobile/tools/make-icons.py

Needs Pillow. Writes PNGs into apps/mobile/assets/. The design is a balanced
bar from the game: arms 1 : 2, a heavy weight on the short arm, a light weight
on the long arm, and the game's unit dots along the bar.
"""

from pathlib import Path

from PIL import Image, ImageDraw

SIZE = 1024
SS = 4  # supersampling factor for smooth edges

PAPER = (246, 241, 231, 255)
WOOD = (138, 106, 59, 255)
STRING = (107, 98, 83, 255)
INK = (43, 42, 40, 255)
ORANGE = (217, 130, 43, 255)
TICK = (246, 241, 231, 255)
WHITE = (255, 255, 255, 255)

ASSETS = Path(__file__).resolve().parent.parent / "assets"


def draw_glyph(d: ImageDraw.ImageDraw, scale: float, ox: float, oy: float, mono=None) -> None:
    """The mobile, in a 1024 design space, mapped by scale and offset."""

    def p(x, y):
        return (ox + x * scale) * SS, (oy + y * scale) * SS

    def circle(cx, cy, r, fill):
        x0, y0 = p(cx - r, cy - r)
        x1, y1 = p(cx + r, cy + r)
        d.ellipse([x0, y0, x1, y1], fill=mono or fill)

    def line(x0, y0, x1, y1, w, fill):
        d.line([p(x0, y0), p(x1, y1)], fill=mono or fill, width=round(w * scale * SS))

    bar_y = 420
    left_x, pivot_x, right_x = 222, 422, 822  # arms 1 : 2, 200 px per unit
    heavy_r, light_r = 118, 84  # 2 x 1 = 1 x 2: the heavy weight sits on the short arm
    drop = 92

    # Strings: ceiling to pivot, and bar ends to weights.
    line(pivot_x, 110, pivot_x, bar_y, 14, STRING)
    line(left_x, bar_y, left_x, bar_y + drop, 14, STRING)
    line(right_x, bar_y, right_x, bar_y + drop, 14, STRING)

    # Bar with rounded ends.
    line(left_x, bar_y, right_x, bar_y, 46, WOOD)
    circle(left_x, bar_y, 23, WOOD)
    circle(right_x, bar_y, 23, WOOD)

    # Unit dots: one per unit of arm length (1 on the left, 2 on the right).
    if mono is None:
        for x in (left_x, pivot_x + 200, right_x):
            circle(x, bar_y, 9, TICK)

    # Pivot.
    circle(pivot_x, bar_y, 30, INK)

    # Weights.
    circle(left_x, bar_y + drop + heavy_r, heavy_r, ORANGE)
    circle(right_x, bar_y + drop + light_r, light_r, ORANGE)


# The glyph's bounding box in design space, used to centre it.
GLYPH_BOX = (222 - 118, 110, 822 + 84, 420 + 92 + 2 * 118)


def render(path: Path, background, fit: float, mono=None, opaque=False) -> None:
    """fit: share of the canvas the glyph's larger side may use."""
    img = Image.new("RGBA", (SIZE * SS, SIZE * SS), background)
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = GLYPH_BOX
    w, h = x1 - x0, y1 - y0
    scale = (SIZE * fit) / max(w, h)
    ox = (SIZE - w * scale) / 2 - x0 * scale
    oy = (SIZE - h * scale) / 2 - y0 * scale
    draw_glyph(d, scale, ox, oy, mono)
    out = img.resize((SIZE, SIZE), Image.LANCZOS)
    # App Store icons must not contain an alpha channel at all.
    (out.convert("RGB") if opaque else out).save(path)
    print(f"wrote {path.relative_to(ASSETS.parent)}")


TRANSPARENT = (0, 0, 0, 0)

# iOS and store icon: full square, opaque, no transparency (Apple requirement).
render(ASSETS / "icon.png", PAPER, fit=0.70, opaque=True)
# Android adaptive layers: launchers crop to about the inner 66%, so stay within it.
render(ASSETS / "android-icon-foreground.png", TRANSPARENT, fit=0.52)
render(ASSETS / "android-icon-monochrome.png", TRANSPARENT, fit=0.52, mono=WHITE)
# Splash: the glyph alone; the background colour comes from app.json.
render(ASSETS / "splash-icon.png", TRANSPARENT, fit=0.90)
