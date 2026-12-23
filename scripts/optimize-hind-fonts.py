"""Convert the existing full Hind TTFs to WOFF2; keep TTF fallback.

Run once from the repository: python scripts/optimize-hind-fonts.py
Requires fonttools[woff]. Review and commit the generated WOFF2 assets and
stylesheet together after browser verification. No build-time dependency.
"""
from pathlib import Path
from tempfile import TemporaryDirectory

from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "public" / "fonts"
CSS = ROOT / "src" / "styles" / "legacy" / "app" / "portal-base.css"
WEIGHTS = ("Regular", "Medium", "SemiBold", "Bold")


def main():
    original_css = CSS.read_bytes().decode("utf-8")
    updated_css = original_css
    for weight in WEIGHTS:
        stem = f"Hind-{weight}"
        old = f'src: url("/fonts/{stem}.ttf") format("truetype");'
        new = (
            f'src: url("/fonts/{stem}.woff2") format("woff2"), '
            f'url("/fonts/{stem}.ttf") format("truetype");'
        )
        if new in updated_css:
            continue
        if updated_css.count(old) != 1:
            raise RuntimeError(f"Expected one existing font-face source for {stem}")
        updated_css = updated_css.replace(old, new)

    with TemporaryDirectory(prefix="hind-woff2-", dir=FONTS) as staging:
        staged = Path(staging)
        for weight in WEIGHTS:
            stem = f"Hind-{weight}"
            source = FONTS / f"{stem}.ttf"
            target = staged / f"{stem}.woff2"
            with TTFont(source, recalcTimestamp=False) as font:
                glyphs = font.getGlyphOrder()
                cmap = font.getBestCmap()
                metrics = dict(font["hmtx"].metrics)
                # Preserve every glyph, OpenType shaping table and font weight.
                font.flavor = "woff2"
                font.save(target)
            with TTFont(target) as converted:
                if (
                    converted.flavor != "woff2"
                    or converted.getGlyphOrder() != glyphs
                    or converted.getBestCmap() != cmap
                    or converted["hmtx"].metrics != metrics
                ):
                    raise RuntimeError(f"Font validation failed: {stem}")
                if not all(code in cmap for code in (0x0041, 0x0905, 0x0915, 0x093F)):
                    raise RuntimeError(f"Expected Latin and Devanagari glyphs: {stem}")
            if target.stat().st_size >= source.stat().st_size:
                raise RuntimeError(f"WOFF2 did not reduce file size: {stem}")
            print(f"{stem}: {source.stat().st_size:,} -> {target.stat().st_size:,} bytes")

        # No CSS references change until every font has passed validation.
        for weight in WEIGHTS:
            name = f"Hind-{weight}.woff2"
            (staged / name).replace(FONTS / name)
        if updated_css != original_css:
            tmp_css = CSS.with_suffix(".css.woff2.tmp")
            tmp_css.write_bytes(updated_css.encode("utf-8"))
            tmp_css.replace(CSS)
    print("WOFF2 assets ready. Original TTF files retained as fallback.")
    print("Review git status, test English/Marathi/Hindi, and commit assets + CSS together.")


if __name__ == "__main__":
    main()
