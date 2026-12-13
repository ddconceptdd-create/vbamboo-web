# Đợt 5: trang Sản phẩm (màn trưng bày tối): yêu cầu cho ChatGPT

Dự án: Next.js 16 App Router, React 19, TypeScript, CSS thuần. Trang `/[locale]/products` mở đầu bằng màn trưng bày `ProductShowcase` (nền tối, mỗi lần một sản phẩm, dải ảnh nhỏ ở đáy, mũi tên trước/sau).

Tệp đính kèm:
- `src/components/showcase/ProductShowcase.tsx`
- `src/components/showcase/ProductThumbnailNavigation.tsx`
- `src/components/showcase/ProductHorizontalCarousel.tsx`
- `src/styles/showcase.css`
- `src/i18n/index.ts` (chỉ cần sửa mục `showcase` của `vi` và `en`)

Không thêm thư viện. Trả lại **toàn văn** từng tệp TSX có sửa. Với `showcase.css` và `i18n/index.ts` (tệp dài), chỉ trả **các đoạn thay đổi**, ghi rõ thay quy tắc nào hoặc chèn sau dòng nào.

## 1. Ảnh sản phẩm ở chính giữa trang

Hiện `.showcase { --centre: 46%; }` (dòng 13 showcase.css) làm sản phẩm đứng lệch trái. Đổi thành `50%` cho mọi cỡ màn hình. Kiểm tra các chỗ khác dùng `--centre` (bóng đổ, gương phản chiếu, viewer 3D, gradient nền `radial-gradient(... at var(--centre) 56%)`) vẫn theo đúng tâm mới. Không được để sản phẩm đè lên khối thông tin bên phải (khối Loại / Vật liệu / kích thước): nếu ở bề rộng 1024–1280px bị chạm, giảm `--wk` (hệ số bề rộng tối đa của ảnh, đang là 0.42 / 0.4 trong ProductHorizontalCarousel) cho khoảng đó bằng CSS hoặc biến, không đẩy ảnh lệch tâm.

## 2. Bỏ chữ "VBamboo" lớn

Bỏ phần tử `<p className="showcase__wordmark">` trong ProductShowcase.tsx và toàn bộ quy tắc CSS `.showcase__wordmark` (kể cả trong media query và phần `[data-dark]`). Bỏ key `wordmark` khỏi i18n nếu không còn dùng.

Dải ảnh nhỏ ở đáy hiện chia hai nửa hai bên chữ VBamboo (`strip(0, half, 'left')` và `strip(half, ..., 'right')`). Khi bỏ chữ: gộp thành **một dải duy nhất, căn giữa**, cuộn ngang khi không đủ chỗ, giữ hành vi đưa ảnh đang chọn vào giữa dải và cách lưu/khôi phục vị trí cuộn (`thumbPositions`, `start`). Sửa CSS `.sc-nav` / `.sc-nav__track` cho phù hợp (bỏ khoảng trống giữa dành cho chữ).

## 3. Lọc theo nhóm sản phẩm ngay trên màn trưng bày

Thêm một hàng chọn nhóm: **Tất cả · Sofa · Ghế · Ghế thư giãn · Đôn · Bàn · Đèn · Kệ · Dù che** (chỉ những nhóm có sản phẩm; dùng `groups` đã có, nhãn "Tất cả"/"All" thêm vào i18n `showcase.all`).

Hành vi:
- Chọn một nhóm thì màn trưng bày **chỉ đi qua sản phẩm của nhóm đó**: mũi tên trước/sau, phím ←/→, vuốt, dải ảnh nhỏ và bộ đếm `01 / 05` đều chỉ tính trong nhóm. Chọn "Tất cả" thì về toàn bộ như hiện nay.
- Khi đổi nhóm: hiện sản phẩm đầu tiên của nhóm (không chạy hiệu ứng trượt sang; đổi thẳng hoặc mờ nhẹ), dải ảnh nhỏ cuộn về đầu.
- Cách làm gợi ý: state `filter: string | null` trong ProductShowcase; `list = filter ? products.filter(p => p.category === filter) : products`; dùng `list` thay `products` cho mọi chỗ tính chỉ số (view.active, go, step, preload ảnh kế bên, onHash, carousel, thumbnails, bộ đếm, aria-live). Khi đổi filter thì đặt lại `view` về `{ active: 0, leaving: [], dir: 1, run: view.run + 1 }` và remount dải ảnh nhỏ bằng `key={filter ?? 'all'}`.
- Đọc nhóm ban đầu từ `?category=` trên URL (đã có đoạn đọc ở useLayoutEffect). Khi người dùng đổi nhóm, cập nhật URL bằng `history.replaceState` (giữ hash nếu có, không cuộn trang, không thêm mục lịch sử). Đoạn useEffect hiện tại tự cuộn xuống danh sách khi có `?category=` chỉ áp dụng lúc **mới vào trang**, không chạy khi người dùng bấm lọc.
- `#slug` trên URL hoặc sản phẩm đã lưu trong sessionStorage mà không thuộc nhóm đang lọc thì bỏ lọc (về "Tất cả") để vẫn mở đúng sản phẩm đó.
- Bỏ ô `<select>` "Đến nhóm sản phẩm" ở góc trái dưới (`.showcase__jump`), vì hàng lọc mới thay nó. Giữ "Cuộn xuống" ở giữa và bộ đếm ở phải.

Vị trí và kiểu:
- Đặt hàng lọc ở **trên cùng, chính giữa** màn trưng bày, cùng hàng với dòng chữ nhỏ "SOFA" của tiêu đề bên trái (khoảng `top` bằng tiêu đề), giữa khối tiêu đề bên trái và biểu tượng thư bên phải.
- Là `<nav aria-label="...">` chứa các `<button type="button" aria-pressed>`. Chữ in hoa, `font: 400 11px/1 var(--sans)`, `letter-spacing: .2em`, màu ngà mờ `rgb(243 236 221 / .55)`; mục đang chọn màu ngà đầy `#f3ecdd` với gạch chân mảnh 1px vàng `#f9ca7f` cách chữ 6px. Khoảng cách giữa các mục `clamp(16px, 2vw, 32px)`. Hover: màu ngà đầy, chuyển màu 300ms. Focus-visible: viền 1px `#f9ca7f`, cách 4px.
- Ẩn hàng lọc khi người xem đang xoay mô hình 3D / giữ sản phẩm, giống các nút khác (thêm `.showcase__filter` vào quy tắc `.showcase :is(.showcase__nav, .sc-arrows, .showcase__foot, ...)` và quy tắc `[data-explore]`).
- Dưới 1024px: hàng lọc nằm ngay dưới thanh tiêu đề, toàn bề ngang, cuộn ngang được (ẩn thanh cuộn), không xuống dòng, padding hai bên 20px. Không để chồng lên tiêu đề sản phẩm: dời tiêu đề xuống tương ứng nếu cần.

## Không được làm

- Không đổi nền tối, hiệu ứng trượt khi chuyển sản phẩm, viewer 3D, chọn phiên bản vật liệu, khối thông tin bên phải.
- Không đổi danh sách sản phẩm bên dưới (`ProductCatalog`).
- Không dùng `100vw` hay margin âm. Giữ các quy tắc `prefers-reduced-motion`.
