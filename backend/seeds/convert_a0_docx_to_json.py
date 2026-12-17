"""
Convert D:\Angleren A0\Qerakanutyun\1..10\*.docx files into structured JSON files
ready for Cloudflare R2 Storage and direct UI rendering.

Usage (from backend/):
    .\venv\Scripts\python.exe -m seeds.convert_a0_docx_to_json
"""

import json
import re
from pathlib import Path

from docx import Document
from docx.oxml.table import CT_Tbl
from docx.oxml.text.paragraph import CT_P
from docx.table import Table
from docx.text.paragraph import Paragraph

SOURCE_DIR = Path(r"D:\Angleren A0\Qerakanutyun")
OUTPUT_DIR = Path(__file__).resolve().parent / "a0_lessons"

ALPHABET_LETTERS = [chr(c) for c in range(ord("A"), ord("Z") + 1)]

LESSON_TITLES = {
    1: "Այբուբեն, տառեր",
    2: "Արտասանություն։ 44 ձայն, տրանսկրիպցիա",
    3: "Կարդալու օրենքներ։ Բաց ու փակ վանկեր, ձայնավորների շեշտադրում",
    4: "Բաղաձայնների համակցություններ, տառերի միացումներ",
    5: "Անձնական դերանուններ",
    6: "Պարզ նախադասություններ",
    7: "Անորոշ բայ",
    8: "Հոգնակի թիվ",
    9: "Բառերի փոփոխություններ և բացառություններ",
    10: "to be բայ",
}


def iter_block_items(doc: Document):
    """Yield paragraphs and tables in document order."""
    body = doc.element.body
    for child in body.iterchildren():
        if isinstance(child, CT_P):
            yield Paragraph(child, doc)
        elif isinstance(child, CT_Tbl):
            yield Table(child, doc)


def parse_docx(docx_path: Path) -> list[dict]:
    doc = Document(str(docx_path))
    blocks: list[dict] = []

    for item in iter_block_items(doc):
        if isinstance(item, Paragraph):
            text = item.text.strip()
            if not text:
                continue
            style_name = (item.style.name or "").lower() if item.style else ""
            is_heading = "heading" in style_name or "title" in style_name
            blocks.append({
                "type": "heading" if is_heading else "paragraph",
                "text": text,
            })
        elif isinstance(item, Table):
            rows: list[list[str]] = []
            for row in item.rows:
                cells = [re.sub(r"\s+", " ", cell.text.strip()) for cell in row.cells]
                if any(cells):
                    rows.append(cells)
            if rows:
                blocks.append({
                    "type": "table",
                    "rows": rows,
                })

    return blocks


def convert_all() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    index: list[dict] = []

    for num in range(1, 11):
        folder = SOURCE_DIR / str(num)
        docx_files = list(folder.glob("*.docx"))
        if not docx_files:
            print(f"Warning: no .docx found in {folder}")
            continue

        docx_path = docx_files[0]
        blocks = parse_docx(docx_path)

        lesson_data: dict = {
            "number": num,
            "level": "A0",
            "track": "grammar",
            "title": LESSON_TITLES.get(num, docx_path.stem),
            "source_file": docx_path.name,
            "r2_json_key": f"a0/Qerakanutyun/lessons/lesson_{num:02d}.json",
            "blocks": blocks,
        }

        if num == 1:
            lesson_data["audio"] = [
                {
                    "label": "Անգլերենի այբուբեն (ABC)",
                    "r2_key": "a0/Qerakanutyun/1/Английский алфавит — ABC (www.lightaudio.ru).m4a",
                },
                {
                    "label": "park (UK)",
                    "r2_key": "a0/Qerakanutyun/1/Bareri artasanutyun/pronunciation_en_park (UK).mp3",
                },
                {
                    "label": "park (US)",
                    "r2_key": "a0/Qerakanutyun/1/Bareri artasanutyun/pronunciation_en_park (US).mp3",
                },
            ]
            lesson_data["alphabet_audio"] = [
                {
                    "letter": letter,
                    "r2_key": f"a0/Qerakanutyun/1/English_Alphabet_26_Audio_Files/{letter}.mp3",
                }
                for letter in ALPHABET_LETTERS
            ]

        out_file = OUTPUT_DIR / f"lesson_{num:02d}.json"
        out_file.write_text(json.dumps(lesson_data, ensure_ascii=False, indent=2), encoding="utf-8")
        index.append({
            "number": num,
            "title": lesson_data["title"],
            "file": out_file.name,
            "r2_json_key": lesson_data["r2_json_key"],
            "blocks_count": len(blocks),
        })
        print(f"Converted lesson {num}: {out_file.name} ({len(blocks)} blocks)")

    (OUTPUT_DIR / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"\nGenerated {len(index)} lesson JSON files in {OUTPUT_DIR}")


if __name__ == "__main__":
    convert_all()
