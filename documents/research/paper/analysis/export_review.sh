#!/usr/bin/env bash
# Export paper.md (capstone version) (Word + PDF). Run from documents/research/paper/.
set -euo pipefail
OUT=export; NAME=paper-v0.3-capstone
mkdir -p "$OUT"
TMP=$(mktemp -d)
# drop the YAML front matter; the body already carries the title and authors
awk 'NR==1 && /^---$/ {fm=1; next} fm && /^---$/ {fm=0; next} !fm' paper.md > "$TMP/paper.md"
pandoc "$TMP/paper.md" -f markdown -t docx --resource-path=. -o "$OUT/$NAME.docx"
pandoc "$TMP/paper.md" -f markdown -t html5 -s --embed-resources --mathml --resource-path=. \
  --css analysis/review.css --metadata pagetitle="Adapt-Learn-Graph capstone paper" -o "$TMP/$NAME.html"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --no-pdf-header-footer --print-to-pdf="$PWD/$OUT/$NAME.pdf" "file://$TMP/$NAME.html" 2>/dev/null
cp "$TMP/$NAME.html" "$OUT/$NAME.html"
rm -rf "$TMP"
ls -l "$OUT"
