# Đợt 4 trang chủ VBamboo: yêu cầu cho ChatGPT

Dự án: Next.js 16 App Router, React 19, TypeScript, CSS thuần. Tệp đính kèm: `src/app/[locale]/page.tsx`, `src/styles/home.css`, `src/components/home/HomeCollections.tsx`, `src/components/Header.tsx`.

Không thêm thư viện. Không đổi nội dung chữ. Trả lại **toàn văn** từng tệp có sửa, mỗi tệp một khối code.

## 1. Thanh tiêu đề trong suốt trên video và trên ảnh bộ sưu tập

Hiện tại (đợt 3) thanh tiêu đề bị ẩn hẳn khi màn bộ sưu tập phủ màn hình (`html[data-hc-active] .site-header { transform: translateY(-100%); opacity: 0 }`), và trên video đôi khi vẫn hiện thanh nền ngà.

Yêu cầu mới: trên **cả video mở đầu và màn bộ sưu tập**, thanh tiêu đề **luôn hiện**, nhưng **không có nền** (trong suốt, không viền dưới). Chỉ hiện logo và chữ menu màu ngà trên ảnh. Ra khỏi hai màn này thì trở lại thanh nền ngà như cũ.

Cách làm:
- `Header.tsx` đã có cơ chế `[data-header-over]`: phần tử nào mang thuộc tính này mà đang nằm dưới thanh tiêu đề thì header có `data-over` (trong suốt, chữ ngà; CSS sẵn trong site.css). Gắn `data-header-over` cho section video (`.hero--home`) và cho section `.hc`.
- Kiểm tra hàm tính trong `Header.tsx`: điều kiện `r.top <= 1 && r.bottom > h`. Với cuộn snap có thể lệch vài px, hãy đổi thành dùng điểm giữa của thanh tiêu đề: phần tử phủ điểm `y = 32px` (tức `r.top <= 32 && r.bottom > 32`). Cũng nghe `resize`, và tính lại một lần sau khi trang tải xong.
- Bỏ quy tắc `html[data-hc-active] .site-header ...` (ẩn header) trong home.css, và bỏ phần `transform/opacity` khỏi transition header. Giữ transition màu nền/màu chữ/viền 500ms.
- Trong `HomeCollections.tsx`: bỏ IntersectionObserver gán `document.documentElement.dataset.hcActive` nếu nó chỉ dùng cho việc ẩn header. Nếu nó còn dùng cho việc dừng tự chuyển ảnh khi không nhìn thấy, giữ phần đó nhưng bỏ dataset.
- Lớp phủ tối mờ phía trên (`.site-header[data-over]::before`, gradient 35% → 0) giữ nguyên để chữ ngà đọc được trên ảnh sáng.

## 2. Ô nhóm sản phẩm: ảnh to hơn, khe hẹp, tên ở giữa

Tham khảo decowood.com: các ảnh sát nhau, khe giữa hai ảnh chỉ khoảng **6 px** màu trắng ngà.

- `.hcat`: nền `#f6f3ee` (ngà nhạt), `gap: 6px`, `padding: 6px`. Lưới 3 cột từ 700px, 2 cột dưới 700px (dùng CSS grid `grid-template-columns: repeat(3, 1fr)` / `repeat(2, 1fr)` thay flex, để khe đều).
- Mỗi ô vẫn tỉ lệ 4:5. **Ảnh phủ kín ô** (`.hcat__media` `inset: 0`, img `object-fit: cover`), không còn viền cát bao quanh. Ảnh studio đã là 4:5 nên vẫn thấy trọn sản phẩm.
- Ảnh dự phòng là ảnh tách nền (đuôi `silhouette.webp` hoặc `.png`): giữ `object-fit: contain` với `inset: 8%` trên nền `#e9e2d6`. Phân biệt bằng một class, ví dụ trong page.tsx thêm `data-fit="contain"` cho ô nào có `category.image` chứa `silhouette`.
- **Tên nhóm ở chính giữa khung ảnh** (giữa theo chiều ngang và chiều dọc): `position:absolute; inset:0; display:grid; place-items:center`. Chữ màu `#fffaf0`, 15px (từ 960px: 17px), `letter-spacing: .22em`, in hoa, font `var(--sans)`, weight 400, `text-shadow: 0 1px 12px rgb(0 0 0 / .35)`.
- Hover (chuột): ảnh `scale(1.02)` trong 1.2s như cũ. Thêm một lớp phủ rất nhẹ `rgb(20 20 18 / 0.08)` trên ảnh để chữ trắng đọc được, và khi hover tăng lên `0.16`.
- Snap: giữ nguyên logic snap mỗi hàng (hàng đầu của mỗi hàng `scroll-snap-align: start`).
- Focus-visible: viền 2px `#f9ca7f` vào trong (`outline-offset: -4px`).

## 3. Khối thương hiệu cuối trang: ảnh rừng tre nửa trái

Ảnh mới: `/brand/bamboo-forest.webp` (1800×2701, ảnh dọc rừng tre).

- Từ 960px: `.hbrand` chia hai nửa bằng nhau. **Nửa trái là ảnh tràn sát mép** (sát trái, sát trên, sát dưới của section, không padding), `object-fit: cover`, `object-position: 50% 40%`. Nửa phải giữ nền xanh vân vải hiện có và phần chữ, căn giữa theo chiều dọc, padding `clamp(40px, 6vw, 96px)`.
- **Bỏ logo lớn** (`.intro__logo`) ở khối này; ảnh thay chỗ của nó.
- Dùng `next/image` với `fill`, `sizes="(min-width: 960px) 50vw, 100vw"`, `quality={85}`, `alt=""` (ảnh trang trí), không eager.
- Dưới 960px: ảnh nằm trên, cao `60svh`, chữ ở dưới trên nền xanh.
- Section vẫn `min-height: 100svh` và `scroll-snap-align: start`. Padding trên của nửa chữ phải chừa chỗ cho header (`max(64px, var(--header-h, 0px))`).

## Không được làm

- Không đổi màn video, ảnh và tốc độ chuyển ảnh của màn bộ sưu tập (5 s, mờ dần 1.8 s).
- Không đổi footer.
- Không dùng `100vw` hay margin âm (gây tràn ngang).
- Giữ các quy tắc `prefers-reduced-motion`.
