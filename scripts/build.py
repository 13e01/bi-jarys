"""Build the portable HTML from the development entry point."""
from base64 import b64encode
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
MIME = {".mp3": "audio/mpeg", ".webp": "image/webp", ".woff": "font/woff"}
ASSET = re.compile(r"(?:\.\./)?(assets/[a-z]+/[a-z0-9.-]+)")


def inline_asset(match):
    path = ROOT / match[1]
    encoded = b64encode(path.read_bytes()).decode("ascii")
    return f"data:{MIME[path.suffix]};base64,{encoded}"


def build():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    html = html.replace('<html lang="kk">', '<html lang="kk" data-portable="bi-jarys">')
    css = (ROOT / "src/styles.css").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="src/styles.css">',
                        f"<style>\n{ASSET.sub(inline_asset, css)}</style>")

    def inline_script(match):
        path = ROOT / match[2]
        source = path.read_text(encoding="utf-8")
        if path.name == "defaults.js":
            source = ASSET.sub(inline_asset, source)
        return f"<script{match[1]}>\n{source}</script>"

    html = re.sub(r'<script([^>]*?) src="(src/[^"]+)"></script>', inline_script, html)
    output = ROOT / "dist/bi-jarys.html"
    output.parent.mkdir(exist_ok=True)
    output.write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build()
