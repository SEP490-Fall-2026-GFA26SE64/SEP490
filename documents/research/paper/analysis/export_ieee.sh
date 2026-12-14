#!/usr/bin/env bash
# Export paper.md in IEEE conference layout (two columns, US Letter) to HTML, PDF and Word.
# Run from documents/research/paper/.
set -euo pipefail
OUT=export; NAME=paper-v0.4-ieee
mkdir -p "$OUT"
TMP=$(mktemp -d)
# drop the YAML front matter; the body carries the title and authors
awk 'NR==1 && /^---$/ {fm=1; next} fm && /^---$/ {fm=0; next} !fm' paper.md > "$TMP/paper.md"
pandoc "$TMP/paper.md" -f markdown -t docx --resource-path=. -o "$OUT/$NAME.docx"
pandoc "$TMP/paper.md" -f markdown -t html5 -s --embed-resources --mathml --resource-path=. \
  --css analysis/ieee.css --metadata pagetitle="Adapt-Learn-Graph capstone paper (IEEE format)" -o "$TMP/raw.html"
# IEEE table captions ("TABLE IV" on its own line) and full-width figures 2, 3 and 5
python3 - "$TMP/raw.html" "$TMP/$NAME.html" <<'PY'
import re, sys
h = open(sys.argv[1], encoding='utf-8').read()
h = re.sub(r'<caption>(\s*(?:<p>)?)Table ([IVXL]+)\.\s*',
           lambda m: f'<caption>{m.group(1)}<span class="tno">TABLE {m.group(2)}</span><br>', h)
def wide(m):
    fig = m.group(0)
    return fig.replace('<figure>', '<figure class="wide">', 1) if re.search(r'Fig\. [235]\.', fig) else fig
h = re.sub(r'<figure>.*?</figure>', wide, h, flags=re.S)
h = re.sub(r'<colgroup>.*?</colgroup>', '', h, flags=re.S)  # let columns size to their content
# hanging reference numbers
def refs(m):
    return re.sub(r'<p>\[(\d+)\]\s*', r'<p><span class="rn">[\1]</span>', m.group(0))
h = re.sub(r'<div class="refs">.*?</div>', refs, h, flags=re.S)
open(sys.argv[2], 'w', encoding='utf-8').write(h)
PY
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --no-pdf-header-footer --print-to-pdf="$PWD/$OUT/$NAME.pdf" "file://$TMP/$NAME.html" 2>/dev/null
cp "$TMP/$NAME.html" "$OUT/$NAME.html"
rm -rf "$TMP"
ls -l "$OUT"
