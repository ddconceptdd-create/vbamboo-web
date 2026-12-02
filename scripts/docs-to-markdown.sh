#!/usr/bin/env bash
# Convert heavy documents (PDF, Word, PowerPoint, Excel) into light Markdown
# with Microsoft MarkItDown, so Claude reads text instead of page images.
#
# Usage:  bash scripts/docs-to-markdown.sh [SOURCE_DIR] [OUT_DIR]
# Default: SOURCE_DIR=/mnt/project-files  OUT_DIR=/mnt/project-files/markdown
#
# - Only top-level files of SOURCE_DIR are converted (not uploads/ or assets).
# - A file is skipped when its .md already exists and is newer.
# - PDFs whose text layer is empty (scanned / flattened) are OCR'd with
#   tesseract (vie+eng) when it is installed; the .md is then marked "OCR".
# - Output is a working copy for reading only: numbers and dimensions must be
#   checked against the original before they go on the website.
set -euo pipefail

SRC="${1:-/mnt/project-files}"
OUT="${2:-/mnt/project-files/markdown}"
mkdir -p "$OUT"

command -v markitdown >/dev/null 2>&1 || pip install -q 'markitdown[pdf,docx,pptx,xlsx]'

slug() { basename "$1" | sed -E 's/\.[^.]+$//; s/[^A-Za-z0-9]+/-/g; s/^-+|-+$//g' | tr 'A-Z' 'a-z'; }

shopt -s nullglob nocaseglob
for f in "$SRC"/*.pdf "$SRC"/*.docx "$SRC"/*.pptx "$SRC"/*.xlsx; do
  md="$OUT/$(slug "$f").md"
  if [[ -f "$md" && "$md" -nt "$f" ]]; then echo "skip  $(basename "$f")"; continue; fi

  body="$(markitdown "$f" 2>/dev/null || true)"
  method="markitdown"
  if [[ ${#body} -lt 200 && "${f,,}" == *.pdf ]] && command -v tesseract >/dev/null 2>&1; then
    tmp="$(mktemp -d)"
    pdftoppm -r 150 -png "$f" "$tmp/p"
    body=""
    for img in "$tmp"/p-*.png; do
      n="$(basename "$img" .png | sed -E 's/^p-0*//')"
      body+=$'\n\n'"## Trang $n"$'\n\n'"$(tesseract "$img" - -l vie+eng 2>/dev/null)"
    done
    rm -rf "$tmp"
    method="OCR tesseract vie+eng (chất lượng trung bình, dấu tiếng Việt có thể sai)"
  fi

  {
    echo "<!-- Nguồn: $(basename "$f") · $(stat -c %s "$f") bytes · chuyển bằng: $method · $(date +%F) -->"
    echo "<!-- Bản đọc nhanh. Số đo, diện tích, giá phải đối chiếu bản gốc trước khi đưa lên web. -->"
    echo
    printf '%s\n' "$body"
  } > "$md"
  echo "done  $(basename "$f") -> $(basename "$md") ($(stat -c %s "$md") bytes, $method)"
done
