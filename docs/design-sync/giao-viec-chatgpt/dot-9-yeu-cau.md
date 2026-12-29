Đợt 9: ảnh trang chủ cùng tỉ lệ, ảnh kết trang Giới thiệu, nền thẻ sản phẩm đổi ngẫu nhiên, phiên bản vật liệu dùng ảnh toàn cảnh.

Next.js 16 (App Router), React 19, TypeScript strict, CSS thuần. Phần ảnh Claude tự làm, bạn CHỈ viết code. Không thêm thư viện. Giữ nguyên mọi thứ không nhắc tới.

TRẢ LỜI: chỉ các đoạn thay thế, mỗi đoạn một khối code, dòng đầu khối ghi `FILE: đường/dẫn` rồi `OLD:` (chép đúng nguyên văn từ đoạn bên dưới, đủ dài để duy nhất) và `NEW:`. Không giải thích dài.

1. Trang chủ: src/app/[locale]/page.tsx và getHome trong src/lib/content.ts
   - Có thể có file content/home/group-<category slug>.webp (ảnh 4:5 dựng sẵn, mọi loại nội thất cùng một tỉ lệ thật). getHome trả thêm `groupImages: Record<string, string>` dùng optionalFile(doc, 'group-<slug>.webp') cho từng CATEGORIES (đã import sẵn trong content.ts).
   - Trong `categories`: nếu home?.groupImages[c.slug] có thì dùng ảnh đó (cutout: false), không thì giữ cách cũ.

2. Trang Giới thiệu, phần kết `.st-finale`: src/components/about/AboutScrollStory.tsx và src/styles/about-story.css
   - Bỏ hẳn hiệu ứng hai nửa ghép lại. Thay bằng MỘT ảnh duy nhất tràn khung (một StoryImage trong một div `.st-finale__media`).
   - Khung cao 100svh, không còn 220vh, không sticky. Chữ và lớp tối hiện sẵn, không phụ thuộc --p.
   - Xoá phần JS chỉ phục vụ finale (đo rect, ghi --p, finaleRef, finaleStageRef, HOLD nếu không còn dùng), nhưng giữ nguyên tiến độ gallery (--bp) và mọi phần khác. Không để biến thừa (ESLint).

3. Thẻ sản phẩm đổi nền ngẫu nhiên: src/lib/content.ts (readProduct, toCard), src/components/ProductCard.tsx, src/components/ProductGrid.tsx, src/app/[locale]/layout.tsx, src/styles/site.css
   - Mỗi thư mục sản phẩm có thể có card-bg-2.webp và card-bg-3.webp: cùng sản phẩm, nền khác. Product thêm `cardGrounds: string[]`; toCard thêm `grounds` (chỉ khi có studioImage).
   - Không được nhấp nháy hay lệch hydration: script nội tuyến sẵn có trong layout (thẻ <html> đã suppressHydrationWarning) đặt `data-ground` = 0, 1 hoặc 2 ngẫu nhiên trên <html> trước khi vẽ. ProductCard nhận `slot` (= chỉ số trong lưới % 3) và render cả ba ảnh, CSS chỉ hiện một ảnh: ảnh số (ground + slot) % 3. Ảnh ẩn dùng display:none để trình duyệt không tải (loading lazy, KHÔNG priority cho ảnh nền phụ).
   - Không có JS hoặc sản phẩm thiếu ảnh nền phụ: hiện ảnh gốc. Các thẻ có 1 hoặc 2 nền vẫn phải luôn hiện đúng một ảnh.

4. Phiên bản vật liệu: readProduct trong src/lib/content.ts, src/components/ProductFinishSelector.tsx, src/styles/site.css
   - Mỗi phiên bản có thể có edition-<key>-room.jpg (ảnh không gian toàn cảnh 16:9, sản phẩm nằm giữa). Edition thêm `room: string | null`; kiểu trong Product và Edition cập nhật theo.
   - Có room: thẻ .finish có data-room, ảnh lấp đầy cả khung (width/height 100%, object-fit cover, object-position 50% 50%, không mask, không transform), coi như không phải cutout, và ảnh nhỏ trên điện thoại (.finishes__chip) vẫn dùng e.image.
   - Không có room: giữ cách cũ.

FILE GỐC
