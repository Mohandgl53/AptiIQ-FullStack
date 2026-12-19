"""Render docs/AptiIQ-Project-Guide.md to a PDF using python-markdown and PyMuPDF Story."""
from pathlib import Path

import fitz
import markdown

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "docs" / "AptiIQ-Project-Guide.md"
TARGET = ROOT / "docs" / "AptiIQ-Project-Guide.pdf"

CSS = """
body { font-family: sans-serif; font-size: 10pt; line-height: 1.45; color: #1f2937; }
h1 { font-size: 17pt; color: #111827; margin-top: 16pt; margin-bottom: 6pt; }
h2 { font-size: 13pt; color: #312e81; margin-top: 12pt; margin-bottom: 4pt; }
h3 { font-size: 11pt; color: #1e293b; margin-top: 9pt; margin-bottom: 3pt; }
p { margin-top: 3pt; margin-bottom: 5pt; }
li { margin-bottom: 2pt; }
code { font-family: monospace; font-size: 9pt; background-color: #f1f5f9; }
hr { margin-top: 8pt; margin-bottom: 8pt; }
"""


def main() -> None:
    text = SOURCE.read_text(encoding="utf-8")
    html = markdown.markdown(text, extensions=["extra"])
    story = fitz.Story(html=html, user_css=CSS)
    writer = fitz.DocumentWriter(str(TARGET))
    mediabox = fitz.paper_rect("a4")
    where = mediabox + (48, 48, -48, -48)
    more = 1
    pages = 0
    while more:
        device = writer.begin_page(mediabox)
        more, _ = story.place(where)
        story.draw(device)
        writer.end_page()
        pages += 1
    writer.close()
    print(f"wrote {TARGET.name}: {pages} pages")


if __name__ == "__main__":
    main()
