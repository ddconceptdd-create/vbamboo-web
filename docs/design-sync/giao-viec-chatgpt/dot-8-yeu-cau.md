Đợt 8: tinh chỉnh trang trưng bày sản phẩm (Product Showcase, đầu trang /products) của VBAMBOO.

Bạn là Senior UI/UX + Art Director cho website nội thất cao cấp (Quiet Luxury, Minimalist, Editorial; tinh thần Karimoku Case, Norm Architects, Minotti, B&B Italia).

Stack: Next.js 16 App Router, React 19 (React Compiler lint: không gọi setState đồng bộ trong effect, không đọc ref trong render), TypeScript strict, CSS thuần. KHÔNG thêm thư viện.

Đính kèm 5 file hiện tại:
- src/styles/showcase.css
- src/components/showcase/ProductShowcase.tsx
- src/components/showcase/ProductHorizontalCarousel.tsx
- src/components/showcase/ProductThumbnailNavigation.tsx
- src/components/showcase/ProductInformationOverlay.tsx

Phần ảnh đã xong (tất cả 30 ảnh đã là cut-out nền trong suốt thật). Bạn chỉ làm code.

GIỮ NGUYÊN: nền xanh đen (.showcase[data-dark]), font, dữ liệu, route, mọi chức năng hiện có: nhóm danh mục (Tất cả · Sofa · Ghế…), giữ-và-kéo để xoay (useSpin), mô hình 3D (InteractiveViewerStage), chọn phiên bản vật liệu, vuốt/kéo đổi sản phẩm, phím mũi tên, lưu vị trí vào sessionStorage, ?category= và #slug, nút liên hệ, bộ đếm "24 / 30", hiệu ứng rời trang, prefers-reduced-motion. Không đổi tên class đang được file khác dùng (.showcase, .sc-*, .piece, .showcase__*).

YÊU CẦU

1. Vùng an toàn cho sản phẩm (Product Safe Area), áp dụng chung:
   - Sản phẩm không bao giờ chồng lên header, thanh danh mục, cụm thông tin hai bên hay thanh thumbnail, kể cả khi đang chuyển động.
   - Chiều cao tối đa khoảng 58–62vh, chiều rộng tối đa 45–50vw; cách thanh danh mục 50–70px; cách thanh thumbnail 60–80px. Tính bằng clamp()/min()/max() theo viewport thật.
   - Căn giữa theo trục ngang, giữ tỷ lệ (không kéo giãn, không cắt).
   - Thêm khả năng chỉnh riêng từng sản phẩm qua biến CSS --scale, --ox, --oy (mặc định 1, 0, 0). Đặt chúng trong sizing() từ một bảng nhỏ trong ProductHorizontalCarousel.tsx (ví dụ const TUNE: Record<string, {scale?:number; ox?:number; oy?:number}> = {}), để trống là được.

2. Bố cục 12 cột: 25% trái (nhãn bộ sưu tập + tên sản phẩm), 50% giữa (sản phẩm), 25% phải (thông tin, Xem chi tiết, mũi tên).
   - Cụm tên xuống gần 1/3 chiều cao màn hình.
   - Cụm thông tin phải đưa lên gần trục giữa.
   - Bất đối xứng có chủ đích. Không thêm khung, card hay nền hộp.

3. Typography (desktop):
   - Nhãn bộ sưu tập 11–12px; tên sản phẩm 40–52px, serif, nhẹ.
   - Menu danh mục 12–13px.
   - Nhãn thông số 12–13px; giá trị 15–16px; các giá trị Rộng/Sâu/Cao thẳng một cột.
   - CTA Xem chi tiết 13–14px, underline animation khi hover.
   - Chữ phụ sáng hơn hiện tại.
   - Bớt in hoa và letter-spacing lớn.

4. Ánh sáng:
   - Gradient sáng rộng, mềm từ phía trên phía sau sản phẩm; giảm quầng xanh nhân tạo.
   - Contact shadow mềm theo vị trí chân thật (--base, --sl, --sr đã có).
   - BỎ hiệu ứng phản chiếu gương (.piece__mirror) và bỏ mix-blend-mode multiply.
   - Không glow, bloom, vignette hay drop-shadow nặng; giữ màu vật liệu trung thực.

5. Thanh thumbnail:
   - Hiện khoảng 9–13 món cùng lúc trên desktop, vẫn đủ 30.
   - Mỗi ô 72–96px, khoảng cách 20–32px.
   - Món đang chọn opacity 1; các món khác 0.45–0.6; hover sáng dần và phóng 3–5%.
   - Underline mảnh, mềm dưới món đang chọn.
   - Tự trượt đưa món đang chọn về giữa.
   - Hỗ trợ chuột, trackpad, bàn phím (mũi tên khi focus trong thanh), vuốt.
   - Ẩn scrollbar; giữ "24 / 30".

6. Chuyển động:
   - Biến: --ease-luxury: cubic-bezier(0.22,1,0.36,1); --duration-product: 900ms; --duration-content: 650ms; --duration-thumbnail: 700ms; --duration-hover: 350ms; --stagger-delay: 60ms.
   - Sản phẩm cũ: opacity 1→0, scale 1→0.97. Sản phẩm mới: opacity 0→1, scale 1.03→1, kèm dịch 20–30px theo hướng điều hướng (thay cho kiểu trượt cả màn hiện tại).
   - Tên sản phẩm: mask reveal từ dưới lên.
   - Thông số: stagger 50–80ms.
   - Bóng đổ đổi cùng ảnh.
   - Không nhấp nháy, không nhảy bố cục.
   - Chỉ dùng transform, opacity, clip-path. Có prefers-reduced-motion.

7. Responsive, kiểm tra đủ các cỡ: 3840×2160, 2560×1440, 1920×1080, 1536×864, 1440×900, 1366×768, 1024×768, 768×1024, 430×932, 390×844, 375×812.
   - Trên mobile là một cột theo thứ tự: tên → ảnh → thumbnail → thông tin → CTA; menu danh mục cuộn ngang.

KẾT QUẢ CẦN TRẢ: toàn bộ nội dung từng file cần thay (mỗi file một code block riêng, ghi rõ đường dẫn ở dòng đầu), không rút gọn, không placeholder, không bỏ chức năng. Chỉ trả những file bạn thay đổi. Cuối cùng liệt kê ngắn các thay đổi.
