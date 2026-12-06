# Bản rút gọn để chỉnh motion và layout

Trên nhánh này website được rút gọn để build nhanh, nhưng vẫn đủ nhiều mục để thấy chuyển động (cập nhật 06/12/2026):

| Mục | Giữ lại |
|---|---|
| Bộ sưu tập | đủ 5 bộ |
| Sản phẩm | 10 sản phẩm, 2 mỗi bộ: Bosento, Wave (Sofa); Tabouret Table, Tabouret Chair (Slender Lines); Gentleman, Baron (The Nobility); Verner, Sandy (The Sands); A-Line, Kink (The Light). Ưu tiên sản phẩm được hotspot/FilmProduct của bộ sưu tập trỏ tới. Gentleman là mẫu đầy đủ nhất (video, 3D, 3 phiên bản vật liệu). |
| Dự án | đủ 3 dự án mẫu |
| Giới thiệu, Trang chủ, Liên hệ, Cửa hàng | giữ nguyên |

Các sản phẩm giữ nguyên cả thư mục (không bỏ video hay ảnh), để trang sản phẩm hiển thị đúng như bản thật và việc khôi phục không phải ghép file.

Mọi thứ khác **không bị xóa**: chỉ được chuyển nguyên vẹn sang `content-archive/` (website không đọc thư mục này, Vercel cũng bỏ qua qua `.vercelignore`). File `index.txt` đầy đủ được giữ trong `content-archive/<mục>/index.txt`.

## Khôi phục đủ nội dung (1 bước)

```bash
bash scripts/restore-full-content.sh
git add -A content content-archive && git commit -m "Khôi phục đủ nội dung"
```

Các chỉnh sửa đã làm trên 10 sản phẩm, 5 bộ sưu tập, 3 dự án đang giữ trong lúc rút gọn vẫn được giữ, vì các thư mục đó không bị di chuyển.

Lưu ý: nhánh `main` và các nhánh PR khác vẫn đủ 30 sản phẩm; chỉ nhánh này rút gọn.
