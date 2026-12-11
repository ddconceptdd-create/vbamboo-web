Bạn là front-end developer. Dự án: website nội thất tre VBamboo (Next.js 16 App Router, React, CSS thuần, không Tailwind). Mục tiêu đợt này: web đang có quá nhiều hiệu ứng, làm mất cảm giác sang trọng. Cần làm web "tĩnh và sang" hơn, theo tinh thần Karimoku Case, Norm Architects, Decowood: ảnh là chính, nền trơn, chữ ít, gần như không có hiệu ứng.

ĐỢT 1 chỉ làm 2 việc:
(1) Viết MỘT file CSS mới: src/styles/calm.css. File này nạp SAU CÙNG nên chỉ cần ghi đè, KHÔNG sửa các file CSS cũ.
(2) Sửa file src/app/[locale]/layout.tsx: nạp calm.css và bỏ màn hình logo mở đầu (Splash).

TUYỆT ĐỐI GIỮ NGUYÊN (không được ảnh hưởng):
- Trang Bộ sưu tập: các khối có class .cine, .cs, .cs-float (giữ toàn bộ hiệu ứng chuyển cảnh của chúng).
- Trang Sản phẩm nền tối: các khối .showcase, .catalog, article.product, và mọi thứ nằm trong [data-page-theme].
- Không đổi nội dung chữ, không đổi HTML của các trang khác.

===== YÊU CẦU CHO calm.css =====
Đặt hằng ở đầu file:
  Bộ chọn "vùng được giữ hiệu ứng" = .cine, .cs, .cs-float, .showcase, .catalog, .product, [data-page-theme]
Dùng :not(:is(<vùng giữ>) *) để loại trừ vùng này.

A. Bỏ hiệu ứng "cuộn tới mới hiện" ở mọi nơi trừ vùng giữ hiệu ứng.
   Hiện tại globals.css có:
   .js [data-reveal] { opacity: 0; transform: translate3d(0, 28px, 0); transition: ...; transition-delay: var(--d, 0ms); }
   .js [data-reveal='image'] { clip-path: inset(6% 0 0 0); transition: clip-path 1400ms ...; }
   .js [data-reveal='image'] img { transform: scale(1.08); transition: transform 1800ms ...; }
   about.css còn có biến thể .js .ab [data-reveal='rise'] (opacity 0 + transform).
   => Ngoài vùng giữ hiệu ứng: mọi [data-reveal] và ảnh bên trong phải hiện ngay: opacity 1, transform none, clip-path none, transition none. Dùng độ ưu tiên đủ cao (ví dụ html.js ...) để thắng các quy tắc trên, hạn chế !important.

B. Bỏ hiệu ứng mờ dần khi vào trang: .page-enter đang có animation page-in 700ms.
   => .page-enter:not(.cs) { animation: none; }

C. Bỏ nền vân vải: class .woven đang dùng background-image: linear-gradient(...), url('/brand/woven-texture-wide.webp').
   => .woven: giữ màu nền xanh rêu var(--moss), bỏ background-image (none). Áp dụng cho footer, menu mobile, khối giới thiệu trang chủ.

D. Khối "Trải nghiệm tận nơi" (.visit) đang có nền thủy mặc: background nhiều radial-gradient + .visit::before chứa ảnh /brand/bamboo-mist.webp với mix-blend-mode.
   => .visit: nền trơn var(--ivory-2); .visit::before { display: none; }

E. Bớt màu vàng trên chữ nhãn nhỏ (.eyebrow):
   - Trên nền sáng: .eyebrow màu var(--ink-muted).
   - Trên nền xanh (.woven .eyebrow, .on-moss .eyebrow): màu var(--on-moss-muted) thay cho var(--gold).
   - Không đụng tới eyebrow trong vùng giữ hiệu ứng.

Các biến màu có sẵn trong globals.css: --moss #2d3826, --ivory #f6f1e7, --ivory-2 #efe8da, --ink #23231f, --ink-muted #5b5a53, --on-moss-muted #b9c0ae, --gold #f9ca7f.

Mỗi phần A–E có một dòng chú thích tiếng Anh ngắn ở đầu. Viết CSS gọn, không thêm hiệu ứng mới.

===== YÊU CẦU CHO layout.tsx =====
1. Thêm dòng import '@/styles/calm.css'; ngay SAU dòng import '@/styles/rules.css';
2. Bỏ import Splash và bỏ <Splash /> trong <body>.
3. Trong thẻ <script> ở <head>, chỉ giữ phần thêm class 'js'; bỏ toàn bộ phần sessionStorage / data-splash. Kết quả: __html: "document.documentElement.classList.add('js')"
   Sửa chú thích phía trên thẻ script cho đúng.
4. Không đổi gì khác.

File layout.tsx hiện tại:
```tsx
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import '@fontsource/be-vietnam-pro/300.css';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@/styles/globals.css';
import '@/styles/site.css';
import '@/styles/theme-forest.css';
import '@/styles/theme-night.css';
import '@/styles/story.css';
import '@/styles/collections.css';
import '@/styles/collection-story.css';
import '@/styles/showcase.css';
import '@/styles/about.css';
import '@/styles/typography.css';
import '@/styles/rules.css';
import { LOCALES, getDict, isLocale, type Locale } from '@/i18n';
import { getCategoriesInUse, getSearchIndex, getSite, IS_PRODUCTION } from '@/lib/content';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import RevealObserver from '@/components/RevealObserver';
import ScrollMotion from '@/components/ScrollMotion';
import Splash from '@/components/Splash';

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));

export const viewport: Viewport = {
  themeColor: '#2D3826',
  width: 'device-width',
  initialScale: 1,
};

(… generateMetadata giữ nguyên, không cần viết lại …)

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDict(locale);
  const [index, site, categories] = await Promise.all([getSearchIndex(locale), getSite(), getCategoriesInUse()]);

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* Marks the page as JS-enabled before paint, and shows the opening logo screen once per visit. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "var d=document.documentElement;d.classList.add('js');try{if(!sessionStorage.getItem('vb-splash'))d.setAttribute('data-splash','')}catch(e){d.setAttribute('data-splash','')}",
          }}
        />
      </head>
      <body>
        <Splash />
        <a className="skip-link" href="#main">
          {dict.nav.skip}
        </a>
        <Header locale={locale} dict={dict.nav} searchDict={dict.search} index={index} />
        <main id="main">{children}</main>
        <Footer locale={locale} site={site} categories={[...categories]} />
        <RevealObserver />
        <ScrollMotion />
      </body>
    </html>
  );
}
```

===== CÁCH TRẢ LỜI =====
- Khối code 1: toàn bộ nội dung file src/styles/calm.css.
- Khối code 2: chỉ phần import ở đầu layout.tsx (đã sửa).
- Khối code 3: hàm LocaleLayout (đã sửa).
- Cuối cùng: tối đa 5 gạch đầu dòng giải thích ngắn. Không cần giải thích dài.
