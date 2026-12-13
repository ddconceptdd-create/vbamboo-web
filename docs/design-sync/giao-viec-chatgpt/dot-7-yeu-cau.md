Đợt 7 — Trang About dạng "scroll story" chia đôi màn hình (Next.js 16 App Router, React 19, TypeScript, CSS thuần, không thêm thư viện).

Tham chiếu: video kiến trúc (ảnh nhỏ giữa màn hình phóng to đến toàn màn hình; nửa trái ảnh đứng yên, nửa phải trượt dọc lần lượt các khối nội dung nền sáng/tối xen kẽ; cuối trang hai nửa ảnh khớp thành một khung toàn màn hình). Cảm giác: sang trọng, tĩnh, chậm (karimoku-case.com, normcph.com).

HÃY VIẾT 2 FILE MỚI, mỗi file trong MỘT tin nhắn riêng, code đầy đủ, không rút gọn:

FILE 1: src/components/about/AboutScrollStory.tsx ('use client')

Props:
type Pic = { src: string; alt: string; caption?: string };
type Block = { id: string; num: string; label: string; title: string; statement?: string; paragraphs: string[]; tone: 'light' | 'dark'; still: Pic | null; gallery: Pic[] };
type Props = {
  intro: { src: string | null; alt: string; title: string; eyebrow: string; scrollLabel: string };
  blocks: Block[];
  finale: { src: string | null; alt: string; title: string; text: string };
  children?: React.ReactNode; // giá trị cốt lõi + nút CTA, đặt sau finale
};

Cấu trúc:
A. <section className="st-intro" data-header-over=""> cao 260vh; bên trong .st-intro__stage position sticky top 0 cao 100svh, overflow hidden.
   - Ảnh next/image fill phủ toàn stage (object-fit cover), bị cắt bằng clip-path: inset(var(--iy) var(--ix) round var(--ir)).
   - Biến --p (0→1) theo tiến độ cuộn qua section. Lúc p=0 khung là ô nhỏ giữa màn hình (rộng ~26vw, cao ~30svh: --ix = 37vw, --iy = 35svh, bo góc 2px). p=1 → inset 0 (phủ kín). Dùng easing easeInOutCubic.
   - Ảnh bên trong scale 1.25 → 1 cùng lúc (cảm giác phóng to).
   - Lúc p<0.15 hiện eyebrow + title nhỏ màu chữ tối ở trên/dưới ô ảnh; khi p>0.75 title lớn màu trắng hiện dần ở giữa ảnh (opacity theo p). Dòng "scrollLabel" nhỏ ở đáy.
B. <section className="st-split">: desktop (≥960px) grid 2 cột 50/50.
   - Cột trái .st-split__still: position sticky top 0 cao 100svh; chồng tất cả ảnh still của các block (absolute, inset 0); ảnh của block đang hoạt động opacity 1, scale 1.06→1, chuyển 1.1s cubic-bezier(.2,.7,.2,1); các ảnh khác opacity 0. Block nào không có still thì giữ ảnh trước đó. Góc dưới trái: số chương "01 / 06" nhỏ màu trắng.
   - Cột phải: các <article className="st-block" data-tone="light|dark" id={id}> min-height 100svh, padding clamp(48px,8vw,120px) clamp(28px,5vw,88px), nền light = #efebe4 chữ #1c1b19, dark = #161614 chữ #ece7df. Nội dung căn trên/giữa: label nhỏ chữ hoa letter-spacing .14em ("01 — Khởi nguồn"), h2 (font-family kế thừa, font-weight 400, clamp(30px,3.4vw,52px), line-height 1.08), statement (nếu có, in nghiêng lớn hơn đoạn văn), các đoạn văn (max-width 34em, 15–16px, line-height 1.7).
   - Block đang hoạt động: IntersectionObserver (rootMargin '-45% 0px -45% 0px') → setActive(index).
   - Hiệu ứng chữ từng dòng: khi block vào khung nhìn lần đầu, h2 và mỗi đoạn văn được tách thành dòng thật (bọc từng từ trong span, đo offsetTop, gom thành <span class="st-line"><span class="st-line__in">…</span></span>), mỗi dòng trượt từ translateY(105%) opacity 0 lên 0, so le 70ms, 900ms cubic-bezier(.2,.7,.2,1). Tách lại khi resize (debounce 200ms). Giữ text gốc cho trình đọc màn hình (aria-label trên phần tử hoặc giữ thứ tự chữ nguyên vẹn).
   - Gallery trong block (nếu có): hàng ngang ảnh (2 ảnh: tỉ lệ 4/5 sát nhau khe 6px; 3 ảnh: một hàng 3 cột khe 6px, ảnh giữa cao hơn chút), nằm dưới chữ. Mỗi ảnh: khung overflow hidden, ảnh bên trong scale 1.12→1 và translateY(6%→0) theo tiến độ block (biến --bp của block 0→1), mềm mại. Caption nhỏ dưới ảnh.
   - Mobile (<960px): không sticky; mỗi block hiện ảnh still của nó ở đầu block (tỉ lệ 4/5), cột trái ẩn.
C. <section className="st-finale" data-header-over=""> cao 220vh, stage sticky 100svh:
   - Cùng một ảnh chia làm hai nửa: .st-finale__half--l (left:0,width:50%) và --r (left:50%), mỗi nửa chứa ảnh rộng 100vw (nửa trái object-position canh để ghép đúng: dùng một div rộng 200% với background/next-image, nửa phải dịch -50%).
   - Theo --p: lúc 0 nửa trái translateY(-18svh) và nửa phải translateY(18svh), cả hai scale .86 với khe giữa; p=1 khớp lại thành một khung toàn màn hình liền mạch (transform none).
   - Khi p>0.8: title + text trắng hiện ở góc dưới trái trên lớp phủ gradient tối nhẹ.
D. Sau finale render {children} trong <div className="st-after">.

Chuyển động:
- Một listener scroll + resize duy nhất (passive), gom bằng requestAnimationFrame, tính tiến độ từng phần tử bằng getBoundingClientRect và đặt CSS variable (--p cho intro/finale, --bp cho từng block có gallery). Không setState trong scroll (chỉ ghi style).
- prefers-reduced-motion: reduce → intro hiện khung toàn màn hình ngay, không clip/scale, chữ hiện ngay không tách dòng, finale ghép sẵn, ảnh still đổi không chuyển động.
- Dọn listener/observer khi unmount. Không lỗi hydration (tách dòng chỉ chạy trong effect).
- Ảnh dùng next/image với fill + sizes hợp lý (intro/finale '100vw', still '(min-width:960px) 50vw, 100vw', gallery '(min-width:960px) 16vw, 50vw'). Ảnh intro priority.
- Ảnh null → div nền #d9d3c9.

FILE 2: src/styles/about-story.css — toàn bộ style cho các class trên (tiền tố st-), không dùng !important, không đụng class khác. Có @media (max-width: 959px) và @media (prefers-reduced-motion: reduce).

Không viết page.tsx (tôi sẽ tự nối dữ liệu). Chỉ trả 2 file, mỗi file một khối code đầy đủ.
