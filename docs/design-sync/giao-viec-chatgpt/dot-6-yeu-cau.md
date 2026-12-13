# Đợt 6: trang Giới thiệu tĩnh lại, và một bộ lọc nhóm cho trang Sản phẩm

Dự án: Next.js 16 App Router, React 19, TypeScript, CSS thuần. Không thêm thư viện. Trả **toàn văn** mọi tệp có sửa hoặc tệp mới, mỗi tệp một khối code, **ghi đường dẫn tệp ngay trước khối**. Viết tất cả trong câu trả lời (không đưa dạng tệp tải về). Giữ thụt lề 2 dấu cách.

Mục tiêu chung (chủ web DD): sang, tĩnh, đơn giản như karimoku-case.com và normcph.com. Ảnh lớn, chữ, khoảng trắng. Không hiệu ứng trôi, không lá rơi, không sương mù, không parallax.

---

## Việc A. Trang Giới thiệu `/[locale]/about`

Tệp đính kèm: `src/app/[locale]/about/page.tsx` (bản hiện tại), `src/components/about/AboutCinematicHero.tsx`, `src/components/about/LivingBambooVideo.tsx`, `src/components/about/BambooValues.tsx`, `src/components/about/chapters.ts`, `src/components/Media.tsx`.

Hiện trang dùng nhiều lớp hiệu ứng: `FogDissolveTransition` (sương mù + lá tre rơi `FogLeaves`), `ParallaxScope` + `data-depth` (ảnh trôi theo cuộn), `JourneyPath` (đường vẽ chạy dọc trang), `ChapterProgressIndicator` (chỉ báo chương bên cạnh), `ChapterExit`, `ScrollTextReveal` và `FocusText` (chữ hiện dần theo cuộn), `EditorialImageReveal` (ảnh trượt vào), `BotanicalLineDrawing` (nét vẽ tự vẽ), `SketchToReality` (sân khấu dính khi cuộn), cụm 12 ảnh "ab-memory" bay lơ lửng, chữ cái khổng lồ phía sau (B, V, C) do `EditorialStoryChapter` vẽ.

**Viết lại `page.tsx`** thành một trang biên tập tĩnh. **Không dùng** bất kỳ thành phần nào kể trên. Giữ nguyên **nội dung và dữ liệu** (`getAbout()`, `chapters`, `PICKS`, `films`, `principles`, cách lấy ảnh/chú thích, `generateMetadata`). Các component cũ để nguyên trong thư mục (sẽ xoá sau), chỉ là không import nữa.

Dùng **class mới tiền tố `abt-`** (không dùng lại class `ab-*` cũ, vì `about.css` cũ vẫn còn được nạp). Viết **tệp CSS mới `src/styles/about-calm.css`** cho toàn bộ trang (tôi sẽ import nó sau `calm.css`). Biến có sẵn: `--ivory #f6f1e7`, `--ivory-2 #efe8da`, `--charcoal #23231f`, `--ink-muted #5b5a53`, `--moss #2d3826`, `--moss-deep #222b1d`, `--serif` (Cormorant Garamond), `--sans`, `--section` (khoảng cách dọc giữa các phần), `--header-h`. Ảnh nền xanh vân vải: `/brand/green-ground.webp`. Màu vàng nhấn `#f9ca7f`. Có class `.container` sẵn (bề ngang nội dung).

Bố cục mới, từ trên xuống:

0. **Mở đầu**: giữ `AboutCinematicHero` (phim rừng tre, tên VBAMBOO, khẩu hiệu, mũi tên xuống) nhưng **bỏ lớp bọc `FogDissolveTransition`**: phim chỉ phủ một màn hình, cuộn bình thường. Mũi tên trỏ tới `#origin` (thêm `id="origin"` cho phần 01).
1. **01 Nguồn gốc** (nền ngà): hai cột từ 960px. Trái: nhãn nhỏ "01 — {label}", tiêu đề serif, các đoạn văn. Phải: một ảnh dọc 4:5 (`PICKS.origin.shoot`) kèm chú thích. Nếu có `films.origin` thì dùng phim thay ảnh (vẫn khung 4:5, `LivingBambooVideo`).
2. **02 Chất liệu**: một ảnh/phim **tràn ngang** tỉ lệ 21:9 (`PICKS.material.strip`, hoặc `films.material`), không chữ đè lên. Bên dưới, nền ngà: tiêu đề + đoạn văn ở cột trái, hai ảnh nhỏ (`nodeA` 1:1, `nodeB` 4:5) xếp cạnh nhau ở cột phải.
3. **03 Triết lý** (khoảng lặng): nền xanh `/brand/green-ground.webp` (màu nền `#242b20`), chữ ngà, căn giữa, cao tối thiểu 80svh. Câu `statement` lớn bằng serif (clamp 32–56px), bên dưới là `title` nhỏ và các đoạn văn, bề ngang tối đa 760px. Nếu có `films.philosophy` thì làm nền phim phía sau, phủ lớp tối 55% để chữ đọc được.
4. **04 Tay nghề**: tiêu đề + các đoạn văn (dạng trích dẫn serif nghiêng nhẹ) ở trên, căn trái trong `.container`. Bên dưới là **lưới ảnh tĩnh**: 3 cột từ 960px, 2 cột dưới đó, khe 6px (giống ô nhóm sản phẩm ở trang chủ), mỗi ảnh tỉ lệ **4:5**, `object-fit: cover`. Lấy tối đa **9 ảnh** đầu của chương craft. Chú thích nhỏ dưới mỗi ảnh nếu có. Nếu có `films.craft`, đặt phim 16:9 tràn bề ngang `.container` trước lưới.
5. **05 Thiết kế**: tiêu đề + văn ở trên. Rồi **hai ảnh cạnh nhau** (từ 960px): bản ký họa (`PICKS.design.sketch`, `contain` trên nền ngà-2) và sản phẩm thật (`PICKS.design.photo`), mỗi ảnh có nhãn nhỏ "Ký họa" / "Sản phẩm" (en: "Sketch" / "The piece"). Bên dưới, hàng 3 ảnh nhỏ: `sketch2` (contain), `photo2`, `detail`, cùng chiều cao hàng (dùng grid, mỗi ô tỉ lệ 4:5, ảnh 16:9 cũng đặt trong ô 4:5 với cover).
6. **06 Không gian**: ảnh (hoặc `films.space`) **tràn toàn màn hình** cao 100svh, lớp phủ gradient tối từ dưới lên (35% → 0), chữ ngà ở góc dưới trái trong `.container`: nhãn "06 — {label}", tiêu đề, các đoạn văn (bề ngang tối đa 520px).
7. **07 Tầm nhìn** (nền ngà): tiêu đề lớn serif căn giữa, các đoạn văn căn giữa (bề ngang tối đa 680px), rồi `BambooValues` (giữ component), rồi nút "Khám phá bộ sưu tập" là `Link` thường tới `/{locale}/collections` với class `btn btn--ghost`.

Quy tắc chung cho trang:
- Không animation, không transition ngoài hover màu chữ của link. Không `data-reveal`, không `data-depth`.
- Thang chữ gọn: nhãn chương 12px in hoa `letter-spacing .18em` màu `--ink-muted` (trên nền tối: `rgb(243 236 221 / .7)`); tiêu đề serif `clamp(30px, 3.2vw, 48px)` weight 400; văn 16–17px, `line-height 1.75`, bề ngang tối đa 62ch; chú thích ảnh 12px.
- Khoảng cách dọc giữa các phần: `var(--section)`.
- Mỗi phần là `<section aria-labelledby>` với tiêu đề `h2` có id `ch-01` … `ch-07`.
- Ảnh dùng `Media` như code cũ (hàm `photo()`), hoặc `next/image` với `fill` + `sizes` hợp lý. Ảnh thiếu thì giữ cách hiện ô thay thế mờ như hàm `photo()` cũ nhưng dùng class mới.
- Không dùng `100vw` cho bề ngang (gây tràn ngang); ảnh tràn ngang dùng `width: 100%` của khối cha không có padding.
- Dưới 960px mọi phần thành một cột.
- Giữ `prefers-reduced-motion` (phim vẫn có nút tạm dừng trong `LivingBambooVideo`).

---

## Việc B. Trang Sản phẩm: hai bộ lọc nhóm luôn đồng bộ

Tệp đính kèm: `src/components/showcase/ProductShowcase.tsx` (bản mới nhất), `src/components/ProductCatalog.tsx`.

Hiện có hai nơi chọn nhóm: hàng lọc trên màn trưng bày (`ProductShowcase`, state `filter`, ghi `?category=` bằng `replaceState`) và hàng ô ảnh nhóm ở đầu danh sách bên dưới (`ProductCatalog`, state `category`, cũng ghi `?category=`). Hai nơi không biết nhau, nên chọn ở trên thì danh sách dưới không đổi và ngược lại.

Yêu cầu: **một trạng thái nhóm chung**:
- Tạo tệp nhỏ `src/lib/category-sync.ts`: hằng `CATEGORY_EVENT = 'vb:category'`, hàm `announceCategory(slug: string | null, from: 'showcase' | 'catalog')` phát `CustomEvent` trên `window` với `detail: { slug, from }`.
- Trong `ProductShowcase`: khi người dùng chọn nhóm (`changeGroup`) thì gọi `announceCategory(..., 'showcase')`. Lắng nghe sự kiện; nếu `from === 'catalog'` và khác `filter` hiện tại thì đổi nhóm (giống `changeGroup` nhưng **không** phát lại sự kiện, không cuộn trang).
- Trong `ProductCatalog`: khi chọn ô nhóm **ở chế độ "theo loại sản phẩm"** thì phát `announceCategory(key, 'catalog')`. Lắng nghe sự kiện; nếu `from === 'showcase'` thì `setCategory(slug)` (không đổi chế độ, không phát lại, không cuộn). Ở chế độ "theo bộ sưu tập" không phát gì.
- Cả hai vẫn ghi `?category=` bằng `replaceState` như hiện nay; không thêm mục lịch sử.
- Dọn listener khi unmount.

Không đổi giao diện của hai hàng lọc trong việc B.
