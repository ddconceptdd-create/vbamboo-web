#!/usr/bin/env bash
# Đưa toàn bộ nội dung đã cất trong content-archive/ trở lại content/.
# Dùng khi đã chỉnh xong motion/layout trên bản rút gọn (1 mẫu mỗi mục).
#   bash scripts/restore-full-content.sh
# Sau đó commit: git add -A content content-archive && git commit -m "Khôi phục đủ nội dung"
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d content-archive ] || { echo "Không có content-archive/: nội dung đã đầy đủ."; exit 0; }
for section in content-archive/*/; do
  s=$(basename "$section")
  for item in "$section"*; do
    n=$(basename "$item")
    if [ "$n" = "index.txt" ]; then
      cp "$item" "content/$s/index.txt"          # danh sách thứ tự đầy đủ
    else
      git mv "$item" "content/$s/$n" 2>/dev/null || mv "$item" "content/$s/$n"
    fi
  done
done
rm -rf content-archive
echo "Đã khôi phục đủ nội dung vào content/."
