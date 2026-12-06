# Bản rút gọn để chỉnh motion và layout (06/12/2026)

Trên nhánh này website chỉ còn **1 mẫu mỗi mục** để build nhanh và chỉnh nhẹ:

| Mục | Giữ lại | Lý do chọn |
|---|---|---|
| Sản phẩm | 08-gentleman-chair | đủ trường nhất: video + video mobile, 3D (.glb), 3 phiên bản vật liệu, tuyên ngôn nháp, bản vẽ, swatch, ảnh studio |
| Bộ sưu tập | 03-the-nobility | chứa Gentleman (hotspot + FilmProduct trỏ đúng) |
| Dự án | 02-khach-san-boutique-mau | có Gentleman trong danh sách sản phẩm |
| Giới thiệu, Trang chủ, Liên hệ, Cửa hàng | giữ nguyên | vốn chỉ có 1 bộ nội dung |

Mọi thứ khác **không bị xóa**: chỉ được chuyển nguyên vẹn sang `content-archive/` (website không đọc thư mục này, Vercel cũng bỏ qua qua `.vercelignore`). File `index.txt` đầy đủ được giữ trong `content-archive/<mục>/index.txt`.

## Khôi phục đủ nội dung (1 bước)

```bash
bash scripts/restore-full-content.sh
git add -A content content-archive && git commit -m "Khôi phục đủ nội dung"
```

Các chỉnh sửa đã làm trên Gentleman / The Nobility / dự án mẫu trong lúc rút gọn vẫn được giữ, vì 3 thư mục đó không bị di chuyển.

Lưu ý: nhánh `main` và các nhánh PR khác vẫn đủ 30 sản phẩm; chỉ nhánh này rút gọn.
