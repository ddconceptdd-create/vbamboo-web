@AGENTS.md

# Đọc tài liệu lớn: Markdown trước, PDF sau

Để giảm dung lượng (token) khi đọc tài liệu:

1. Trước khi mở một PDF, Word, PowerPoint hay Excel lớn, tìm bản chữ trong `/mnt/project-files/markdown/` (mục lục: `README.md` trong thư mục đó). Đọc bản `.md` trước.
2. Chưa có bản `.md` thì chạy `bash scripts/docs-to-markdown.sh` (dùng Microsoft MarkItDown; PDF chỉ có ảnh quét thì tự OCR bằng tesseract nếu máy có). Sau đó cập nhật bảng trong `README.md` của thư mục `markdown/`.
3. Chỉ mở PDF gốc hoặc ảnh trang khi cần xem hình (mặt bằng, phối cảnh, ảnh sản phẩm) hoặc kiểm chứng một con số. Khi đó mở đúng trang cần, không đọc cả file.
4. Số đo, diện tích, giá, ngày tháng lấy từ bản `.md` chưa được đưa lên web nếu chưa đối chiếu bản gốc. Bản OCR có độ tin cậy thấp.
5. Tài liệu ghi "CONFIDENTIAL" (ví dụ hồ sơ chuyển nhượng Măng Đen) không đưa nội dung lên web khi chưa có xác nhận của DD.
