"""Build an offline Xiu Studio file using the Python standard library."""

from pathlib import Path
import sys

WEB = Path(__file__).resolve().parent / "web"


def standalone():
    page = (WEB / "index.html").read_text(encoding="utf-8")
    css = (WEB / "style.css").read_text(encoding="utf-8")
    page = page.replace('<link rel="stylesheet" href="style.css">', f"<style>{css}</style>")
    for name in ("story", "art", "video", "app"):
        js = (WEB / f"{name}.js").read_text(encoding="utf-8")
        page = page.replace(f'<script src="{name}.js"></script>', f"<script>{js}</script>")
    return page


if __name__ == "__main__":
    target = Path(sys.argv[1] if len(sys.argv) > 1 else "dist/Xiu-Studio.html")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(standalone(), encoding="utf-8")
    print(target.resolve())
