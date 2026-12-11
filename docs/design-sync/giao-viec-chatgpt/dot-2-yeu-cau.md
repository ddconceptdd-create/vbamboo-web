Bạn là front-end developer cấp cao. Dự án: website nội thất tre VBamboo, Next.js 16 (App Router, React 19, TypeScript), CSS thuần (không Tailwind), 2 ngôn ngữ vi/en. Phong cách mục tiêu: sang trọng, tĩnh, ảnh lớn sắc nét, như karimoku-case.com và decowood.com. Không thêm hiệu ứng nào ngoài những gì được yêu cầu dưới đây.

# ĐỢT 2: LÀM LẠI TRANG CHỦ

Trang chủ mới chỉ có 4 màn, cuộn chuột là "bắt" trọn từng màn (scroll snap):

1. VIDEO toàn màn hình (giữ nguyên khối hero hiện tại, không sửa).
2. BỘ SƯU TẬP: một màn hình toàn khung, ảnh bộ sưu tập phủ kín, sắc nét.
   - Góc dưới bên trái: 2 dòng chữ, kiểu Karimoku Case:
     dòng nhỏ "BỘ SƯU TẬP 01" (en: "COLLECTION 01"), số có 2 chữ số;
     dòng lớn: tên bộ sưu tập IN HOA, chữ sans mảnh, giãn chữ rộng (letter-spacing ~0.3em), màu trắng ngà.
   - Khi đổi sang bộ sưu tập khác, 2 dòng chữ TRƯỢT TỪ DƯỚI LÊN và hiện dần (translateY 100% → 0, mỗi dòng nằm trong khung overflow:hidden; dòng lớn trễ 80ms; 700ms, ease-out). Đây là hiệu ứng duy nhất của màn này cùng với ảnh mờ chéo (crossfade 900ms) khi đổi ảnh.
   - Góc dưới bên phải: 2 nút mũi tên ← → mảnh (SVG nét 1.2px), không có nền, không có viền tròn.
   - Bấm vào ảnh (hoặc vào chữ) → mở trang bộ sưu tập /{locale}/collections/{slug}.
   - Không tự chuyển (no autoplay). Bàn phím: ← → khi khối đang được focus. Vuốt ngang trên điện thoại (pointer events, ngưỡng 40px).
   - Có lớp tối mờ rất nhẹ ở góc dưới trái (linear-gradient) để chữ đọc được.
3. NHÓM SẢN PHẨM: lưới ảnh liền nhau kiểu Decowood, 3 cột, KHÔNG có khoảng hở giữa các ảnh.
   - Mỗi ô cao 100svh (điện thoại: 1 cột, mỗi ô 70svh). Tên nhóm (vd "SOFA", "GHẾ THƯ GIÃN") ở chính giữa ô, chữ in hoa, trắng, cỡ ~15px, giãn chữ 0.12em.
   - Hàng cuối nếu thiếu ô thì các ô còn lại tự giãn cho đủ hàng (dùng flex-wrap + flex: 1 1 33.333%).
   - Bấm ô → /{locale}/products?category={slug}#catalog
   - Hover (chỉ máy tính): ảnh phóng rất nhẹ scale 1.03 trong 1.2s. Không có hiệu ứng nào khác.
   - Mỗi HÀNG là một điểm snap (snap-align: start ở các ô của cột đầu là đủ, hoặc bọc mỗi hàng; chọn cách gọn nhất).
4. KHỐI THƯƠNG HIỆU + TRẢI NGHIỆM TẬN NƠI (nền xanh, cao tối thiểu 100svh):
   - Nền: ảnh /brand/green-ground.webp (đã có sẵn), background-size: cover, màu dự phòng #242b20.
   - Bên trái: logo vàng (giữ nguyên phần tử `<span className="logo intro__logo" aria-hidden="true" />` như hiện tại).
   - Bên phải: tiêu đề serif (introTitle), đoạn giới thiệu (introText), link "Tìm hiểu thêm →" tới /{locale}/about.
   - Dưới đó, cách một đường kẻ mảnh (1px, màu rgb(249 202 127 / 0.25)): tiêu đề nhỏ "Trải nghiệm tận nơi" (d.home.visitTitle), một dòng visitText, và link "Tìm cửa hàng →" (d.home.visitCta).
     Link này: nếu cửa hàng đầu tiên có mapsUrl thì mở mapsUrl ở tab mới (target="_blank" rel="noopener"); nếu không thì tới /{locale}/stores.
   - Màu chữ: tiêu đề #f3ecdd, đoạn văn #c2c6b4, link màu vàng #f9ca7f.
   - Khối này snap-align: start. Footer phía sau: snap-align: end.

BỎ khỏi trang chủ: slider bộ sưu tập cũ (CollectionShowcase), "Những thiết kế tiêu biểu", "Dự án", "Xưởng & con người", khối "Trải nghiệm tận nơi" cũ (.visit). Không xóa các component đó khỏi dự án (trang khác có thể dùng), chỉ bỏ khỏi trang chủ.

SCROLL SNAP chỉ áp dụng cho trang chủ:
```css
html:has(.home-snap) { scroll-snap-type: y mandatory; }
@media (prefers-reduced-motion: reduce) { html:has(.home-snap) { scroll-snap-type: y proximity; } }
```
Các màn 1, 2, khối 4 và mỗi hàng của màn 3: scroll-snap-align: start. Footer (.site-footer): scroll-snap-align: end (chỉ khi html:has(.home-snap)).
Header cao var(--header-h) và nằm đè trên ảnh, nên các màn vẫn cao 100svh (không trừ header).

# TẠO / SỬA CÁC FILE SAU

## A. src/components/home/HomeCollections.tsx (MỚI, 'use client')
Props:
```ts
type Slide = { slug: string; href: string; name: string; image: string | null; focus: string; alt: string };
type Props = {
  slides: Slide[];
  eyebrow: string;            // "Bộ sưu tập" | "Collection"
  labels: { prev: string; next: string; show: string }; // aria-label
};
```
- Dùng next/image: `<Image src fill sizes="100vw" quality={90} style={{ objectFit: 'cover', objectPosition: focus }} />`. Ảnh đầu priority=false (video ở trên đã là LCP), các ảnh còn lại loading lazy. Tất cả ảnh nằm chồng lên nhau, ảnh active opacity 1, còn lại 0 (crossfade).
- Chữ góc trái: `eyebrow.toUpperCase() + ' ' + String(i+1).padStart(2,'0')` và `name.toUpperCase()`. Dùng `key={active}` trên khối chữ để mỗi lần đổi slide animation chạy lại.
- Toàn khối là `<section className="hc" aria-roledescription="carousel" aria-label={eyebrow}>`. Mỗi slide là một `<Link>` phủ toàn khung (aria-label = labels.show + ' ' + name), chỉ slide active có tabIndex 0.
- Không dùng thư viện ngoài (không GSAP, không framer-motion).

## B. src/app/[locale]/page.tsx (VIẾT LẠI)
Dữ liệu dùng:
```ts
import { getCollections, getHome, getProducts, getStores } from '@/lib/content';
import { CATEGORIES, getDict, t, type Locale } from '@/i18n';
```
- `getCollections()` trả mảng Collection: `{ slug: string; name: string; heroImage: string|null; opening: string|null; openingFocus: string; heroAlt: Bi; ... }`. Ảnh slide: `c.opening ?? c.heroImage`, focus: `c.opening ? c.openingFocus : '50% 50%'`.
- `getProducts()` trả mảng Product: `{ category: string; heroImage: string|null; gallery: { image: string|null; kind: 'architectural'|'studio'|'detail'; alt: Bi }[]; ... }`.
  Ảnh cho mỗi nhóm sản phẩm: duyệt CATEGORIES theo thứ tự, lấy các sản phẩm thuộc nhóm đó; ảnh = ảnh `gallery` đầu tiên có kind === 'architectural' của sản phẩm đầu tiên có ảnh như vậy; nếu không có thì `heroImage` của sản phẩm đầu tiên. Bỏ nhóm không có sản phẩm hoặc không có ảnh.
  Tên nhóm: `c[locale]` (CATEGORIES = [{ slug, vi, en, one }]).
- `getStores()` trả mảng Store `{ mapsUrl: string|null; ... }`; lấy phần tử đầu.
- `getHome()` trả `{ heroImage, heroImageMobile, heroAlt: Bi, video, heroTitle: Bi, introTitle: Bi, introText: Bi, ... }`.
- Từ điển: d.home.collectionsEyebrow, d.home.slidesPrev, d.home.slidesNext, d.home.slidesShow, d.home.visitTitle, d.home.visitText, d.home.visitCta, d.common.readMore.
- Ô nhóm sản phẩm viết thẳng trong page.tsx (server component), dùng `<Link>` + next/image (fill, sizes="(min-width: 700px) 34vw, 100vw", quality={85}).
- Bọc toàn trang: `<div className="home-snap">`.
- GIỮ NGUYÊN y hệt khối hero video hiện tại (copy nguyên văn từ code bên dưới).

Code hero hiện tại (giữ nguyên):
```tsx
<section className="hero hero--home" aria-label="VBamboo">
  <div className="hero__media">
    <HeroImage src={home?.heroImage ?? heroCollection?.heroImage} mobileSrc={home?.heroImageMobile} alt={t(home?.heroAlt, locale)} />
    {home?.video && (
      <HeroVideo
        video={home.video}
        labels={{ pause: d.home.pauseVideo, play: d.home.playVideo, video: d.home.videoLabel, soundOn: d.home.soundOn, soundOff: d.home.soundOff }}
      />
    )}
  </div>
  <div className="hero__shade" aria-hidden="true" />
  <h1 className="hero__title-2026">{t(home?.heroTitle, locale) || '2026 COLLECTION'}</h1>
  <a href="#collections" className="hero__down" aria-label={d.home.toCollections}>
    <svg width="18" height="22" viewBox="0 0 18 22" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <path d="M9 1v19M2 13l7 7 7-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </a>
</section>
```
(heroCollection = collections.find((c) => c.slug === home?.heroCollection) ?? collections[0]; imports: HeroImage từ '@/components/HeroImage', HeroVideo từ '@/components/HeroVideo'). Ngay sau hero đặt `<span id="collections" className="home-anchor" aria-hidden="true" />` rồi tới HomeCollections.

## C. src/styles/home.css (MỚI)
Toàn bộ CSS cho: .home-snap, .hc (màn bộ sưu tập), .hcat (lưới nhóm sản phẩm), .hbrand (khối thương hiệu). Quy ước:
- Font chữ: var(--sans) (Be Vietnam Pro) cho chữ thường và chữ in hoa; var(--serif) (Cormorant Garamond) chỉ cho tiêu đề introTitle.
- Không có transition nào khác ngoài: crossfade ảnh 900ms, chữ trượt lên 700ms, hover ảnh nhóm 1.2s.
- @media (prefers-reduced-motion: reduce): tắt hết transition/animation trong home.css.
- Kích thước: chữ nhỏ góc trái 11px giãn 0.24em; tên bộ sưu tập clamp(18px, 1.2vw + 10px, 26px) giãn 0.3em, weight 300. Lề góc trái/phải: clamp(20px, 3vw, 48px), cách đáy clamp(24px, 4vh, 48px).
- Khối 4 dùng grid 2 cột trên máy tính (≥960px), 1 cột trên điện thoại; nội dung căn giữa theo chiều dọc; max-width 1200px.

## D. src/app/[locale]/layout.tsx
Thêm `import '@/styles/home.css';` ngay SAU dòng `import '@/styles/calm.css';`. Không đổi gì khác.

## E. src/styles/calm.css (THÊM VÀO CUỐI FILE, phần F)
Thay mọi nền xanh vân vải cũ bằng nền xanh mới. Các khai báo hiện có cần ghi đè:
```css
/* globals.css */  .woven { background-image: linear-gradient(...), url('/brand/woven-texture-wide.webp'); }
/* calm.css đợt 1 */ .woven { background-color: var(--moss); background-image: none; }   ← sửa lại khối này
/* theme-forest.css */ [data-theme='forest'] { background-color: var(--forest); background-image: linear-gradient(rgb(27 34 23 / 0.45), ...), url('/brand/woven-texture-wide.webp'); }
/* theme-forest.css */ :root:has([data-page-theme='forest']) body::before { background: linear-gradient(rgb(27 34 23 / 0.45), ...), url('/brand/woven-texture-wide.webp') center / cover no-repeat; }
/* about.css */ .ab-ch--philosophy { background: var(--ab-moss) url('/brand/woven-texture-wide.webp') center / cover; background-blend-mode: multiply; }
```
Yêu cầu: tất cả dùng `#242b20 url('/brand/green-ground.webp') center / cover no-repeat`, không còn lớp gradient phủ tối, không blend-mode. Sửa khối C của đợt 1 (.woven) thay vì viết thêm khối trùng. Độ ưu tiên selector phải bằng hoặc cao hơn bản gốc (calm.css nạp sau cùng nên bằng là đủ).

## F. next.config.ts
Trong `images`, thêm `qualities: [75, 85, 90]` (Next 16 bắt buộc khai báo các mức quality khác 75).

# CÁCH TRẢ LỜI
Trả về lần lượt từng file, mỗi file một khối code đầy đủ, có dòng tiêu đề tên file ngay trên khối:
1. src/components/home/HomeCollections.tsx
2. src/app/[locale]/page.tsx
3. src/styles/home.css
4. calm.css: toàn bộ file sau khi sửa (file hiện tại ở dưới)
5. 2 dòng cần thêm/sửa cho layout.tsx và next.config.ts
Cuối cùng tối đa 6 gạch đầu dòng ghi chú. Code phải chạy được ngay, không để TODO.

File calm.css hiện tại:
```css
/* Calm layer (design phase 1, 2026-12-11): fewer effects, plainer grounds.
   Loaded last. Protected regions keep their own motion and colours:
   .cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme] */

/* A. Show reveal elements and their images immediately. */
html.js [data-reveal]:not(:is(.cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme])):not(:is(.cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme]) *),
html.js [data-reveal] img:not(:is(.cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme])):not(:is(.cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme]) *) {
  opacity: 1;
  transform: none;
  clip-path: none;
  transition: none;
}

/* B. Remove the page entrance animation. */
.page-enter:not(.cs) {
  animation: none;
}

/* C. Replace the woven texture with solid moss. */
.woven {
  background-color: var(--moss);
  background-image: none;
}

/* D. Give the visit section a solid ivory background. */
.visit {
  background: var(--ivory-2);
}

.visit::before {
  display: none;
}

/* E. Use muted label colors on light and moss backgrounds. */
.eyebrow:not(:is(.cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme])):not(:is(.cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme]) *) {
  color: var(--ink-muted);
}

:is(.woven, .on-moss, [data-theme='forest']) .eyebrow:not(:is(.cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme])):not(:is(.cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme]) *) {
  color: var(--on-moss-muted);
}
```
