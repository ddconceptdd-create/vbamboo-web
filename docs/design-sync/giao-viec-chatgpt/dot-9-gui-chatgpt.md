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

=== src/app/[locale]/page.tsx (dòng 1,60)
```
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import HeroImage from '@/components/HeroImage';
import HeroVideo from '@/components/HeroVideo';
import HomeCollections from '@/components/home/HomeCollections';
import { getCollections, getHome, getProducts, getStores } from '@/lib/content';
import { CATEGORIES, getDict, isLocale, t, type Locale } from '@/i18n';

/**
 * Home (design phase 2, 2026-12-11): four screens that the scroll snaps to.
 * 1 film · 2 collections, one full-screen photo each · 3 product groups, edge-to-edge tiles · 4 brand + visit on green.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const d = getDict(locale);
  const [collections, home, products, stores] = await Promise.all([getCollections(), getHome(), getProducts(), getStores()]);
  const heroCollection = collections.find((c) => c.slug === home?.heroCollection) ?? collections[0];
  const slides = collections.map((c) => ({
    slug: c.slug,
    href: `/${locale}/collections/${encodeURIComponent(c.slug)}`,
    name: c.name,
    image: c.heroImage ?? c.opening,
    focus: '50% 50%',
    alt: t(c.heroAlt, locale) || c.name,
  }));
  // One whole-product photo per group: the first studio shot in that group, else the first product's card or hero.
  const categories = CATEGORIES.flatMap((c) => {
    const group = products.filter((product) => product.category === c.slug);
    const first = group[0];
    let image = first?.galleryCard.image || first?.heroImage;
    for (const product of group) {
      const shot = product.gallery.find((item) => item.kind === 'studio' && item.image);
      if (shot?.image) {
        image = shot.image;
        break;
      }
    }
    // A cut-out (silhouette) has no ground of its own: show it whole on sand instead of filling the tile.
    return image ? [{ slug: c.slug, name: c[locale], image, cutout: /silhouette|\.png$/i.test(image.split(/[?#]/)[0] ?? '') }] : [];
  });
  const mapsUrl = stores[0]?.mapsUrl?.trim();

  return (
    <div className="home-snap">
      {/* 1 — Film */}
      <section className="hero hero--home" data-header-over="" aria-label="VBamboo">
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
```

=== src/app/[locale]/layout.tsx (dòng 50,130)
```
      : 'Contemporary bamboo furniture handcrafted in Vietnam for architects, designers and hospitality projects.',
    openGraph: { images: ['/brand/cover.webp'], siteName: 'VBamboo' },
    robots: IS_PRODUCTION ? undefined : { index: false, follow: false },
  };
}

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
        {/* Marks the page as JS-enabled before paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
      </head>
      <body>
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

=== src/lib/content.ts (dòng 1,30)
```
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import type { Bi, Locale } from '@/i18n';
import { CATEGORIES, t } from '@/i18n';
import {
  biField,
  cells,
  field,
  fieldAll,
  fileUrl,
  optionalFile,
  imagesIn,
  listFolders,
  listItems,
  num,
  readDoc,
  sectionOf,
  sectionText,
  slugOf,
  splitBi,
  warn,
  yes,
  zipBi,
  type Block,
  type Doc,
} from './folders';

/** Width / height of a product photo, read from its file header (JPEG, PNG, WebP); null when unknown. */
```

=== src/lib/content.ts (dòng 120,215)
```

/** "Order: 25" in info.txt, or the position in index.txt (× 10). */
const orderOf = (doc: Doc, position: number) => num(field(doc, 'Order')) ?? position;
const byOrder = <T extends { order: number }>(list: T[]) =>
  list.map((e, i) => ({ e, i })).sort((a, b) => a.e.order - b.e.order || a.i - b.i).map(({ e }) => e);

const EMPTY: Bi = { vi: '', en: '' };
const bi = (vi: string, en: string): Bi => ({ vi, en });

/* --------------------------------------------------------------------------
   Types
   -------------------------------------------------------------------------- */
export type Option = { key: string; name: Bi; detail: Bi; swatchColor: string; swatchImage: string | null };
export type DrawingView = 'plan' | 'front' | 'side' | 'rear' | 'all';
/** Which orthographic view a drawing is, from its caption (VI or EN). */
const drawingView = (caption: string): DrawingView =>
  /các hình chiếu|elevations and plan|views/i.test(caption)
    ? 'all'
    : /mặt bằng|plan/i.test(caption)
      ? 'plan'
      : /mặt sau|rear|back/i.test(caption)
        ? 'rear'
        : /bên|side/i.test(caption)
          ? 'side'
          : 'front';
export type GalleryKind = 'architectural' | 'studio' | 'detail';

export type Product = {
  slug: string;
  /** Product code (Code: …), shown only when given. */
  code: string;
  name: string;
  nameVi: string;
  sample: boolean;
  category: string;
  collection: string | null;
  order: number;
  featured: boolean;
  typeLabel: Bi;
  summary: Bi;
  story: Bi;
  heroImage: string | null;
  heroStyle: 'cutout' | 'photo';
  cardImage: string | null;
  /** object-position of the hover crop (CardPhoto: file | x | y). */
  cardFocus: string;
  /** Card studio shot already composed on the master studio background (StudioPhoto), 4:5. */
  studioImage: string | null;
  /** Picture in the Collections page gallery, cropped 4:5 (GalleryPhoto: file | x | y), else the room photo. */
  galleryCard: { image: string | null; cutout: boolean; focus: string };
  /** Transparent version of a white-background studio shot (CardCutout), for the card's studio background. */
  cardCutout: string | null;
  heroAlt: Bi;
  gallery: { image: string | null; kind: GalleryKind; alt: Bi; ratio: number | null }[];
  dimensions: { width: number | null; depth: number | null; height: number | null; seatHeight: number | null; approved: boolean };
  features: Bi[];
  materials: { label: Bi; value: Bi }[];
  materialSwatches: { image: string | null; name: Bi }[];
  frameFinishes: Option[];
  upholstery: Option[];
  versionImages: { finish: string; fabric: string; image: string | null }[];
  /** line: the same drawing as charcoal lines on a transparent ground (scripts/drawings-to-line.mjs). */
  drawings: { image: string | null; line: string | null; view: DrawingView; caption: Bi; background: 'light' | 'dark' }[];
  downloads: { label: Bi; kind: 'sheet' | '2d' | '3d'; file: string | null }[];
  collectionImage: string | null;
  prices: { vnd: number | null; usd: number | null; approved: boolean };
  /** Full-screen opening photo (HeroPhoto, else the first room photo), its mobile crop and focal points. */
  opening: { image: string | null; mobile: string | null; focus: string; focusMobile: string };
  editionMaterial: Bi | null;
  editions: { key: string; name: Bi; note: Bi; image: string; cutout: boolean; bg: string; dark: boolean }[];
  /** Background film that takes over the opening photo (video.mp4 in the folder). */
  film: { src: string; mobile: string | null } | null;
  /** One full turn of the piece (turntable.mp4 in the folder), shown in the product story. */
  turntable: string | null;
  /** Third line of the opening title: Designer field, "-" hides it, empty = brand. */
  designer: Bi | null;
  /** One centred line for the design statement (Statement: VI | EN). Empty = hidden. */
  statement: Bi;
  /** StatementDraft: VI | EN, a line still awaiting VBamboo's approval. Shown on previews only, never in production. */
  statementDraft: Bi;
  /** Where the piece is meant to be used (Usage: VI | EN). */
  usage: Bi;
  /** Showcase on the Products page: the cut-out on its own (cutout.webp, else CardCutout, else the cut-out Photo),
      the edition it shows (CutoutEdition: key) and edition cut-outs (edition-<key>-cut.webp). */
  showcase: { cutout: string | null; edition: string; editionCutouts: Record<string, string> };
  /** Turntable for the showcase: spin-01.webp, spin-02.webp… (12 or more = a full turn), SpinStart: n (first frame shown). */
  spin: { frames: string[]; start: number };
  /** Notes that appear while the piece is turned (SpinNote: from-to | x | y | left/right | VI | EN). */
  spinNotes: { from: number; to: number; x: number; y: number; side: 'left' | 'right'; text: Bi }[];
  /** Notes pinned to a point of the 3D model (ModelNote: x y z | nx ny nz | VI | EN), three at most. */
  modelNotes: { position: string; normal: string; text: Bi }[];
  /** glTF/GLB model for the 360° viewer ("Model: chair.glb"), optional USDZ for iPhone AR. */
  model: { src: string; poster: string | null; ios: string | null } | null;
};

export type Collection = {
```

=== src/lib/content.ts (dòng 306,350)
```
}

/* --------------------------------------------------------------------------
   Products
   -------------------------------------------------------------------------- */
function readProduct(folder: string, order: number): Product | null {
  const doc = readDoc(`products/${folder}`);
  if (!doc) return null;
  const nameBi = biField(doc, 'Name');
  const name = nameBi.en || nameBi.vi || folder;
  const category = field(doc, 'Category').toLowerCase();
  if (!CATEGORIES.some((c) => c.slug === category)) warn(`content/${doc.dir}: unknown Category "${category}"`);

  const photoFile = field(doc, 'Photo');
  const style = /^photo/i.test(field(doc, 'PhotoStyle')) ? 'photo' : 'cutout';
  const drawingsRaw = fieldAll(doc, 'Drawing').map(cells);
  const swatchesRaw = fieldAll(doc, 'Swatch').map(cells);
  const finishes = fieldAll(doc, 'Finish').map((v) => option(doc, v));
  const fabrics = fieldAll(doc, 'Fabric').map((v) => option(doc, v));
  // Material editions (one panel each in the versions section): key | Tên | Name | file | #bg | mô tả | description
  const editions = fieldAll(doc, 'Edition')
    .map((v) => {
      const [key = '', vi = '', en = '', file = '', bg = '', nVi = '', nEn = ''] = cells(v);
      const image = fileUrl(doc, file);
      if (!key || !image) return null;
      const hex = /^#[0-9a-f]{6}$/i.test(bg) ? bg : '#d9cfc0';
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      return {
        key: key.toLowerCase(),
        name: bi(vi, en || vi),
        note: bi(nVi, nEn || nVi),
        image,
        // a transparent cut-out (…-cut.png / .webp) stands on the panel colour; a photograph fills the panel
        cutout: /-cut\.(png|webp)$/i.test(file),
        bg: hex,
        dark: 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45,
      };
    })
    .filter((e): e is NonNullable<typeof e> => !!e);
  const versions = fieldAll(doc, 'VersionPhoto').map((v) => {
    const [combo = '', file = ''] = cells(v);
    const [finish = '', fabric = ''] = combo.split('+').map((s) => s.trim().replace(/^\*$/, '').toLowerCase());
    return { finish, fabric, image: fileUrl(doc, file) };
  });

```

=== src/lib/content.ts (dòng 402,416)
```
    sample: isDraft(doc),
    category,
    collection: field(doc, 'Collection').toLowerCase().replace(/^\d+[-_ .]*/, '') || null,
    order: orderOf(doc, order),
    featured: yes(field(doc, 'Featured')),
    typeLabel: biField(doc, 'Type'),
    summary: bi(intro(doc.vi)[0] ?? '', intro(doc.en)[0] ?? ''),
    story: bi(intro(doc.vi).slice(1).join('\n\n'), intro(doc.en).slice(1).join('\n\n')),
    heroImage,
    heroStyle: style,
    cardImage: card,
    cardFocus: focusOf(`${cardX} ${cardY}`),
    studioImage: fileUrl(doc, field(doc, 'StudioPhoto')),
    cardCutout: fileUrl(doc, field(doc, 'CardCutout')),
    galleryCard: (() => {
```

=== src/lib/content.ts (dòng 445,455)
```
      image: fileUrl(doc, field(doc, 'HeroPhoto')) ?? gallery.find((g) => g.kind === 'architectural')?.image ?? null,
      mobile: fileUrl(doc, field(doc, 'HeroPhotoMobile')),
      focus: focusOf(field(doc, 'HeroFocus')),
      focusMobile: field(doc, 'HeroFocusMobile') ? focusOf(field(doc, 'HeroFocusMobile')) : focusOf(field(doc, 'HeroFocus')),
    },
    editionMaterial: field(doc, 'EditionMaterial') ? biField(doc, 'EditionMaterial') : null,
    editions,
    // Background film for the opening: "Video: file.mp4", or simply video.mp4 dropped in the folder
    // (video-mobile.mp4 alongside, optional, is served to phones and tablets).
    film: (() => {
      const own = field(doc, 'Video');
```

=== src/lib/content.ts (dòng 715,738)
```
}

export const getHome = cache(async () => {
  const doc = readDoc('home');
  if (!doc) return null;
  const text = (names: string[]) => both(doc, (b) => sectionText(sectionOf(b, names)));
  return {
    heroCollection: field(doc, 'Collection').toLowerCase().replace(/^\d+[-_ .]*/, '') || null,
    heroImage: fileUrl(doc, field(doc, 'Photo')),
    heroImageMobile: fileUrl(doc, field(doc, 'PhotoMobile')),
    heroAlt: biField(doc, 'PhotoAlt'),
    video: videoOf(doc, field(doc, 'Video')),
    heroTitle: biField(doc, 'HeroTitle'),
    introTitle: biField(doc, 'IntroTitle'),
    introText: text(['giới thiệu', 'introduction', 'intro']),
    curatedTitle: biField(doc, 'CuratedTitle'),
    workshopTitle: biField(doc, 'WorkshopTitle'),
    workshopText: text(['xưởng', 'xưởng & con người', 'workshop']),
    workshopImages: fieldAll(doc, 'Workshop').map((v) => {
      const [f = '', vi = '', en = ''] = cells(v);
      return { image: fileUrl(doc, f), caption: bi(vi, en || vi) };
    }),
  };
});
```

=== src/lib/content.ts (dòng 866,884)
```
});

export const toCard = (p: Product, locale: Locale, collections: Collection[]) => ({
  slug: p.slug,
  title: productName(p, locale),
  category: p.category,
  collection: p.collection,
  collectionName: collections.find((c) => c.slug === p.collection)?.name ?? null,
  typeLabel: t(p.typeLabel, locale),
  image: p.studioImage ?? p.heroImage,
  imageStyle: p.studioImage ? ('photo' as const) : p.heroStyle,
  cutoutImage: p.studioImage ? null : p.cardCutout,
  hoverImage: p.cardImage && p.cardImage !== p.heroImage ? p.cardImage : null,
  hoverFocus: p.cardFocus,
  alt: t(p.heroAlt, locale) || productName(p, locale),
  hoverAlt: (locale === 'vi' ? `${productName(p, locale)} trong không gian` : `${productName(p, locale)} in situ`),
  sample: p.sample,
});

```

=== src/components/about/AboutScrollStory.tsx (dòng 1,130)
```
'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';

export type Pic = {
  src: string;
  alt: string;
  caption?: string;
};

export type Block = {
  id: string;
  num: string;
  label: string;
  title: string;
  statement?: string;
  paragraphs: string[];
  tone: 'light' | 'dark';
  still: Pic | null;
  gallery: Pic[];
};

export type Props = {
  blocks: Block[];
  finale: {
    src: string | null;
    alt: string;
    title: string;
    text: string;
  };
  children?: React.ReactNode;
};

type StoryImageProps = {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
};

type StoryTextProps = {
  as: 'h2' | 'p';
  text: string;
  className: string;
  id?: string;
};

type MeasuredText = {
  element: HTMLElement;
  output: HTMLElement;
  words: HTMLSpanElement[];
};

const STILL_SIZES = '(min-width: 960px) 50vw, 100vw';
const GALLERY_SIZES = '(min-width: 960px) 16vw, 50vw';

/** Share of the finale's sticky travel used by the motion; the rest holds the full frame. */
const HOLD = 0.78;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function writeProgress(
  element: HTMLElement,
  property: string,
  value: number,
) {
  const next = value.toFixed(5);

  if (element.style.getPropertyValue(property) !== next) {
    element.style.setProperty(property, next);
  }
}

function StoryImage({
  src,
  alt,
  sizes,
  priority = false,
}: StoryImageProps) {
  if (!src) {
    return (
      <div
        className="st-placeholder"
        aria-hidden="true"
      />
    );
  }

  return (
    <Image
      className="st-image"
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
    />
  );
}

/**
 * The original text remains available to screen readers.
 * The second span is populated only after hydration.
 */
function StoryText({
  as: Tag,
  text,
  className,
  id,
}: StoryTextProps) {
  return (
    <Tag
      id={id}
      className={`st-text ${className}`}
    >
      <span className="st-source">{text}</span>
      <span className="st-lines" aria-hidden="true" />
    </Tag>
  );
}

/**
 * Measure the real wrapping of each heading and paragraph.
 * All words are inserted before reading their positions.
 */
function splitLines(container: HTMLElement, animate: boolean) {
  const elements = Array.from(
    container.querySelectorAll<HTMLElement>('.st-text'),
  );
```

=== src/components/about/AboutScrollStory.tsx (dòng 250,535)
```
  }
}

export default function AboutScrollStory({
  blocks,
  finale,
  children,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const finaleRef = useRef<HTMLElement>(null);
  const finaleStageRef = useRef<HTMLDivElement>(null);

  const [active, setActive] = useState(0);

  const uid = useId();

  const finaleTitleId = `${uid}-finale`;

  const activeIndex = Math.min(
    active,
    Math.max(0, blocks.length - 1),
  );

  // A chapter without a still keeps the last available image.
  let activeStill = activeIndex;

  while (activeStill >= 0 && !blocks[activeStill]?.still?.src) {
    activeStill -= 1;
  }

  const currentNumber = (
    blocks[activeIndex]?.num ??
    String(activeIndex + 1)
  ).padStart(2, '0');

  const totalNumber = String(blocks.length).padStart(2, '0');

  useEffect(() => {
    const story = root.current;
    const finaleElement = finaleRef.current;
    const finaleStage = finaleStageRef.current;

    if (
      !story ||
      !finaleElement ||
      !finaleStage
    ) {
      return;
    }

    const articles = Array.from(
      story.querySelectorAll<HTMLElement>('.st-block'),
    );

    const copies = Array.from(
      story.querySelectorAll<HTMLElement>('.st-block__content'),
    );

    const galleryBlocks = articles.filter((article) =>
      article.querySelector('.st-gallery'),
    );

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    const revealed = new Set<HTMLElement>();

    let frame = 0;
    let resizeTimer: number | undefined;
    let disposed = false;

    /**
     * Scroll progress.
     * Read geometry first, then write CSS variables.
     */
    const update = () => {
      frame = 0;

      if (disposed || reducedMotion.matches) return;

      const viewportHeight = window.innerHeight;

      const finaleRect = finaleElement.getBoundingClientRect();

      const finaleHeight = finaleStage.getBoundingClientRect().height;

      // The two halves meet a little before the stage is released, so the full picture holds for a moment.
      const finaleProgress = clamp(
        -finaleRect.top /
          Math.max(1, (finaleRect.height - finaleHeight) * HOLD),
      );

      const galleryProgress = galleryBlocks.map((article) => {
        const rect = article.getBoundingClientRect();

        const progress = clamp(
          (viewportHeight - rect.top) /
            Math.max(1, viewportHeight + rect.height),
        );

        return {
          article,
          progress,
        };
      });

      writeProgress(
        finaleElement,
        '--p',
        finaleProgress,
      );

      for (const { article, progress } of galleryProgress) {
        writeProgress(article, '--bp', progress);
      }
    };

    const requestUpdate = () => {
      if (disposed || frame || reducedMotion.matches) return;

      frame = window.requestAnimationFrame(update);
    };

    /**
     * Recalculate line wrapping without replaying the entrance.
     */
    const remeasure = () => {
      if (disposed || reducedMotion.matches) return;

      for (const copy of revealed) {
        if (copy.isConnected) {
          splitLines(copy, false);
        }
      }

      requestUpdate();
    };

    const onResize = () => {
      requestUpdate();

      window.clearTimeout(resizeTimer);

      resizeTimer = window.setTimeout(() => {
        remeasure();
      }, 200);
    };

    /**
     * The centre of the viewport determines the active still.
     * React state changes only when the active chapter changes.
     */
    const activeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          const index = Number(
            (entry.target as HTMLElement).dataset.stIndex,
          );

          if (Number.isInteger(index) && index >= 0) {
            setActive(index);
          }
        }
      },
      {
        root: null,
        rootMargin: '-45% 0px -45% 0px',
        threshold: 0,
      },
    );

    for (const article of articles) {
      activeObserver.observe(article);
    }

    /**
     * Each text group enters only once.
     */
    const revealObserver = new IntersectionObserver(
      (entries) => {
        if (disposed || reducedMotion.matches) return;

        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          const copy = entry.target as HTMLElement;

          if (revealed.has(copy)) {
            revealObserver.unobserve(copy);
            continue;
          }

          revealed.add(copy);
          revealObserver.unobserve(copy);

          splitLines(copy, true);
        }

        requestUpdate();
      },
      {
        root: null,
        rootMargin: '0px 0px -4% 0px',
        threshold: 0,
      },
    );

    const configureMotion = () => {
      revealObserver.disconnect();

      window.cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);

      frame = 0;

      if (reducedMotion.matches) {
        writeProgress(finaleElement, '--p', 1);

        for (const article of galleryBlocks) {
          writeProgress(article, '--bp', 1);
        }

        for (const copy of copies) {
          restoreLines(copy);
        }

        return;
      }

      for (const copy of copies) {
        if (revealed.has(copy)) {
          splitLines(copy, false);
        } else {
          copy.setAttribute('data-st-wait', '');
          revealObserver.observe(copy);
        }
      }

      requestUpdate();
    };

    configureMotion();

    window.addEventListener('scroll', requestUpdate, {
      passive: true,
    });

    window.addEventListener('resize', onResize, {
      passive: true,
    });

    reducedMotion.addEventListener('change', configureMotion);

    // Recalculate the real line breaks after web fonts finish loading.
    document.fonts.addEventListener('loadingdone', onResize);

    return () => {
      disposed = true;

      window.cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);

      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', onResize);

      reducedMotion.removeEventListener('change', configureMotion);

      document.fonts.removeEventListener('loadingdone', onResize);

      activeObserver.disconnect();
      revealObserver.disconnect();

      for (const copy of copies) {
        restoreLines(copy);
      }

      revealed.clear();

      finaleElement.style.removeProperty('--p');

      for (const article of galleryBlocks) {
        article.style.removeProperty('--bp');
      }
```

=== src/components/about/AboutScrollStory.tsx (dòng 684,765)
```
          </section>
        )}

        {/* C. Two halves become one image */}

        <section
          ref={finaleRef}
          className="st-finale"
          data-header-over=""
          aria-labelledby={finaleTitleId}
        >
          <div
            ref={finaleStageRef}
            className="st-finale__stage"
          >
            <div className="st-finale__half st-finale__half--l">
              <div className="st-finale__canvas">
                <StoryImage
                  src={finale.src}
                  alt={finale.alt}
                  sizes="100vw"
                />
              </div>
            </div>

            <div
              className="st-finale__half st-finale__half--r"
              aria-hidden="true"
            >
              <div className="st-finale__canvas">
                <StoryImage
                  src={finale.src}
                  alt=""
                  sizes="100vw"
                />
              </div>
            </div>

            <div
              className="st-finale__shade"
              aria-hidden="true"
            />

            <div className="st-finale__content">
              <h2
                id={finaleTitleId}
                className="st-finale__title"
              >
                {finale.title}
              </h2>

              {finale.text && (
                <p className="st-finale__text">
                  {finale.text}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* D. Values and collections CTA */}

      <div className="st-after">
        {children}
      </div>
    </div>
  );
}
```

=== src/styles/about-story.css (dòng 30,56)
```
  width: 100%;
  min-width: 0;
}

.st-split,
.st-split__still,
.st-split__blocks,
.st-block,
.st-block__content,
.st-block__copy,
.st-gallery,
.st-gallery__item,
.st-gallery__frame,
.st-finale,
.st-finale__stage,
.st-finale__half,
.st-finale__canvas,
.st-finale__content,
.st-after {
  box-sizing: border-box;
}

.st-image {
  display: block;
  object-fit: cover;
  object-position: center;
}
```

=== src/styles/about-story.css (dòng 490,645)
```
  letter-spacing: 0.01em;
}

/* ==========================================================
   C. FINALE — TWO HALVES BECOME ONE FRAME
   ========================================================== */

.st-finale {
  --p: 0;

  --st-finale-scale: calc(0.86 + 0.14 * var(--p));

  --st-finale-offset: calc(18svh * (1 - var(--p)));

  --st-finale-opacity: clamp(
    0,
    calc((var(--p) - 0.8) * 5),
    1
  );

  position: relative;
  width: 100%;
  height: 220vh;
  margin: 0;
  padding: 0;
  background: var(--st-light);
}

.st-finale__stage {
  position: sticky;
  top: 0;
  width: 100%;
  height: 100svh;
  margin: 0;
  padding: 0;
  overflow: hidden;
  isolation: isolate;
  background: var(--st-light);
}

/* ----------------------------------------------------------
   C1. Image halves
   ---------------------------------------------------------- */

.st-finale__half {
  position: absolute;
  z-index: 1;
  top: 0;
  width: 50%;
  height: 100%;
  overflow: hidden;
  background: var(--st-placeholder-color);
  transform-origin: center;
  will-change: transform;
}

.st-finale__half--l {
  left: 0;

  transform:
    translateY(calc(-1 * var(--st-finale-offset)))
    scale(var(--st-finale-scale));
}

.st-finale__half--r {
  left: 50%;

  transform:
    translateY(var(--st-finale-offset))
    scale(var(--st-finale-scale));
}

/*
 * Each canvas occupies twice the width of its half.
 * Both copies therefore share the same full-screen crop.
 */

.st-finale__canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 200%;
  height: 100%;
  margin: 0;
  padding: 0;
}

.st-finale__half--l .st-finale__canvas {
  transform: translateX(0);
}

.st-finale__half--r .st-finale__canvas {
  transform: translateX(-50%);
}

.st-finale__canvas .st-image {
  object-fit: cover;
  object-position: 50% 50%;
}

/* ----------------------------------------------------------
   C2. Final gradient
   ---------------------------------------------------------- */

.st-finale__shade {
  position: absolute;
  z-index: 2;
  inset: 0;
  background: linear-gradient(
    to top,
    rgb(12 12 10 / 0.4) 0%,
    rgb(12 12 10 / 0.22) 28%,
    rgb(12 12 10 / 0) 68%
  );
  opacity: var(--st-finale-opacity);
  pointer-events: none;
}

/* ----------------------------------------------------------
   C3. Final typography
   ---------------------------------------------------------- */

.st-finale__content {
  position: absolute;
  z-index: 3;
  right: var(--st-pad-x);
  bottom: clamp(56px, 9svh, 132px);
  left: var(--st-pad-x);
  max-width: 680px;
  margin: 0;
  padding: 0;
  color: var(--st-white);
  opacity: var(--st-finale-opacity);
}

.st-finale__title {
  margin: 0;
  color: inherit;
  font-family: inherit;
  font-size: clamp(38px, 5.2vw, 82px);
  font-weight: 400;
  line-height: 1.06;
  letter-spacing: -0.025em;
  text-wrap: balance;
}

.st-finale__text {
  max-width: 34em;
  margin: clamp(20px, 2vw, 32px) 0 0;
  color: inherit;
  font-family: var(--sans, sans-serif);
  font-size: clamp(15px, 1.15vw, 17px);
  font-weight: 400;
  line-height: 1.7;
}

```

=== src/components/ProductCard.tsx (dòng 1,200)
```
import Image from 'next/image';
import Link from 'next/link';
import CardTouch from './CardTouch';
import { categoryLabel, type Locale } from '@/i18n';

export type CardProduct = {
  slug: string;
  title: string;
  category: string;
  collectionName?: string | null;
  typeLabel?: string;
  /** Studio image: a composed 4:5 studio photo, or a cut-out placed on the master studio background. */
  image: string | null;
  imageStyle?: 'cutout' | 'photo';
  /** Transparent copy of a white-background shot: drawn over it, the original then only lends its shadow. */
  cutoutImage?: string | null;
  /** Lifestyle image: the same piece in an architectural space (cross-fades in on hover / first tap). */
  hoverImage?: string | null;
  /** object-position of the lifestyle crop, e.g. '70% 50%'. */
  hoverFocus?: string;
  alt: string;
  hoverAlt?: string;
  sample?: boolean;
  /** Line 1 override, e.g. the category on a collection's own page. */
  eyebrow?: string;
};

/** Column widths of the shared grid (4 / 3 / 2 columns), so phones never download desktop files. */
export const GRID_SIZES = '(min-width: 1200px) 25vw, (min-width: 768px) 34vw, 50vw';

/**
 * One card for every product list: image container (studio → lifestyle), then
 * collection or category, name and a short description, left-aligned under the image.
 */
export default function ProductCard({
  p,
  locale,
  delay = 0,
  sizes = GRID_SIZES,
  priority = false,
}: {
  p: CardProduct;
  locale: Locale;
  delay?: number;
  sizes?: string;
  priority?: boolean;
}) {
  const href = `/${locale}/products/${p.slug}`;
  const cutout = p.imageStyle !== 'photo';
  // A white studio background (JPEG) melts into the plaster wall; transparent cut-outs sit on it as they are.
  const whiteBg = cutout && !!p.image && /\.jpe?g$/i.test(p.image);
  const line1 = p.eyebrow ?? p.collectionName ?? categoryLabel(p.category, locale, true);
  const line3 = p.typeLabel || categoryLabel(p.category, locale, true);
  return (
    <article className="product-card" data-reveal style={{ '--d': `${delay}ms` } as React.CSSProperties}>
      <Link href={href} className="product-image" tabIndex={-1} aria-hidden="true" data-lifestyle={p.hoverImage ? '' : undefined}>
        <span className={`studio-image${cutout ? ' studio-image--cutout' : ''}${whiteBg ? ' studio-image--white' : ''}`}>
          {p.image && <Image src={p.image} alt="" fill sizes={sizes} priority={priority} />}
          {whiteBg && p.cutoutImage && <Image src={p.cutoutImage} alt="" fill sizes={sizes} priority={priority} className="studio-image__cut" />}
        </span>
        {p.hoverImage && (
          <span className="lifestyle-image">
            <Image src={p.hoverImage} alt="" fill sizes={sizes} style={p.hoverFocus && p.hoverFocus !== '50% 50%' ? { objectPosition: p.hoverFocus } : undefined} />
          </span>
        )}
        {p.hoverImage && <span className="product-image__dots" />}
      </Link>
      {p.hoverImage && <CardTouch />}
      <div className="product-card__meta">
        {line1 && <span className="product-card__eyebrow">{line1}</span>}
        <h3 className="product-card__title">
          <Link href={href} className="product-card__name">
            {p.title}
          </Link>
        </h3>
        {line3 && <p className="product-card__desc">{line3}</p>}
      </div>
    </article>
  );
}
```

=== src/components/ProductGrid.tsx (dòng 1,60)
```
import ProductCard, { type CardProduct } from './ProductCard';
import type { Locale } from '@/i18n';

/**
 * The one product grid of the site (all products, filters, collections, related, home):
 * full width, 4 / 3 / 2 equal columns, cards revealed row by row.
 */
export default function ProductGrid({
  cards,
  locale,
  className = '',
  view,
  priorityCount = 0,
}: {
  cards: CardProduct[];
  locale: Locale;
  className?: string;
  view?: 'studio' | 'room';
  /** How many leading studio images load first (the first row). */
  priorityCount?: number;
}) {
  return (
    <div className={`product-grid ${className}`} data-view={view}>
      {cards.map((p, i) => (
        <ProductCard key={p.slug} p={p} locale={locale} delay={(i % 4) * 50} priority={i < priorityCount} />
      ))}
    </div>
  );
}
```

=== src/components/ProductFinishSelector.tsx (dòng 1,130)
```
'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { setSelection, useSelection } from '@/lib/selection';

export type Edition = {
  key: string;
  name: string;
  note: string;
  image: string;
  cutout: boolean;
  bg: string;
  dark: boolean;
};

type Props = {
  editions: Edition[];
  material: string;
  /** Upholstery keys the quote form knows: choosing one here keeps it in the page address. */
  syncKeys: string[];
  /** Quote form address for this product; the chosen edition is added as its fabric. */
  quoteHref: string;
  labels: { eyebrow: string; title: string; lead: string; edition: string; choose: string; show: string };
};

/**
 * The product's versions section ("Phiên bản vật liệu"): the same piece in each of its
 * colours, side by side. The chosen edition travels to the quote request as its fabric.
 * Desktop: one panel open at a time (flex-grow 2.5 against 1, CSS-animated, so a
 * new click carries on from wherever the motion is). Phone: one 4:5 panel that
 * cross-fades, with swatches below and a sideways swipe.
 */
export default function ProductFinishSelector({ editions, material, syncKeys, quoteHref, labels }: Props) {
  const sel = useSelection({ finish: null, fabric: null });
  const fromPicker = editions.find((e) => e.key === sel.fabric && syncKeys.includes(e.key))?.key;
  const [own, setOwn] = useState(editions[0]?.key);
  const active = fromPicker ?? own;
  const touch = useRef<number | null>(null);

  const choose = (key: string) => {
    setOwn(key);
    if (syncKeys.includes(key)) setSelection({ fabric: key });
  };
  const step = (dir: 1 | -1) => {
    const i = editions.findIndex((e) => e.key === active);
    choose(editions[(i + dir + editions.length) % editions.length].key);
  };

  return (
    <section id="versions" className="section finishes" aria-labelledby="finishes-h">
      <header className="container p-head finishes__head">
        <span className="eyebrow">{labels.eyebrow}</span>
        <h2 id="finishes-h" className="section-head__title">{labels.title}</h2>
        <p className="prose">{labels.lead}</p>
      </header>

      <div
        className="finishes__stage"
        style={{ '--n': editions.length } as React.CSSProperties}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
        }}
      >
        {editions.map((e) => {
          const on = e.key === active;
          return (
            <div
              key={e.key}
              className="finish"
              data-active={on || undefined}
              data-dark={e.dark || undefined}
              data-cutout={e.cutout || undefined}
              style={{ '--bg': e.bg } as React.CSSProperties}
              onClick={() => choose(e.key)}
            >
              <div className="finish__media" aria-hidden="true">
                <span className="finish__ghost">{e.name}</span>
                <div className="finish__img">
                  {/* eslint-disable-next-line @next/next/no-img-element -- every edition is loaded with the section, so a switch never waits */}
                  <img src={e.image} alt="" loading="lazy" decoding="async" />
                </div>
              </div>
              <span className="finish__tag" aria-hidden="true">{labels.edition}</span>
              <div className="finish__info">
                <button type="button" className="finish__name" aria-pressed={on} aria-label={labels.show.replace('{name}', e.name)} onClick={(ev) => { ev.stopPropagation(); choose(e.key); }}>
                  {e.name}
                </button>
                <div className="finish__detail">
                  {material && <p className="finish__material">{material}</p>}
                  {e.note && <p className="finish__note">{e.note}</p>}
                  <Link
                    className="finish__choose link-line"
                    href={`${quoteHref}${quoteHref.includes('?') ? '&' : '?'}fabric=${encodeURIComponent(e.key)}`}
                    tabIndex={on ? 0 : -1}
                    onClick={(ev) => { ev.stopPropagation(); choose(e.key); }}
                  >
                    {labels.choose} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Phone: swatches under the single panel */}
      <div className="finishes__swatches" role="group" aria-label={labels.title}>
        {editions.map((e) => (
          <button key={e.key} type="button" aria-pressed={e.key === active} onClick={() => choose(e.key)} style={{ '--bg': e.bg } as React.CSSProperties}>
            <span className="finishes__chip" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.image} alt="" loading="lazy" decoding="async" />
            </span>
            <span className="finishes__chip-name">{e.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
```

=== src/styles/site.css (dòng 3880,3945)
```
  background-color: #eee7dc;
}
.product-image .studio-image,
.product-image .lifestyle-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transition:
    opacity 600ms var(--ge),
    transform 750ms var(--ge);
}
.product-image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
.studio-image {
  opacity: 1;
}
/* Cut-outs stand on the master studio background (wall + floor), centred,
   base on the floor; never stretched, never rotated. */
.studio-image--cutout {
  background: #eee7dc url('/brand/studio-bg.webp') center / cover no-repeat;
}
.studio-image--cutout img {
  /* the piece stands on the floor with air around it, as in an architectural shot */
  inset: 24% 16% 12% !important;
  width: 68% !important;
  height: 64% !important;
  object-fit: contain;
  object-position: 50% 100%;
}
.studio-image--white img {
  mix-blend-mode: multiply;
}
.lifestyle-image {
  opacity: 0;
  transform: scale(1);
}
@media (hover: hover) and (pointer: fine) {
  .product-card[data-ready]:hover .studio-image,
  .product-card[data-ready]:focus-within .studio-image {
    opacity: 0;
  }
  .product-card[data-ready]:hover .lifestyle-image,
  .product-card[data-ready]:focus-within .lifestyle-image {
    opacity: 1;
    transform: scale(1.025);
  }
}
.product-card[data-room] .studio-image,
.catalog__grid[data-view='room'] .studio-image {
  opacity: 0;
}
.product-card[data-room] .lifestyle-image,
.catalog__grid[data-view='room'] .lifestyle-image {
  opacity: 1;
}
.catalog__grid[data-view='room'] .product-card:not(:has(.lifestyle-image)) .studio-image {
  opacity: 1;
}
/* Touch screens: two small dots say "there is a second photo". */
.product-image__dots {
```

=== src/styles/site.css (dòng 4947,5012)
```
.finish {
  position: relative;
  flex: 1 1 0px;
  min-width: 0;
  overflow: hidden;
  background: var(--bg);
  color: var(--charcoal);
  cursor: pointer;
  transition: flex-grow 850ms var(--fe);
}
.finish[data-active] {
  flex-grow: 2.5;
  cursor: default;
}
.finish[data-dark],
.finish:not([data-cutout]) {
  color: var(--ivory);
}
.finish__media {
  position: absolute;
  inset: 0;
}
/* Photographs fill the panel (they carry their own room); cut-outs stand on the panel colour. */
.finish__img {
  position: absolute;
  inset: 0;
}
.finish__img img {
  /* a photograph keeps its full height (legs never cut): narrow panels crop its sides,
     the open panel shows it whole on its own wall colour, edges feathered into it */
  position: absolute;
  left: 50%;
  top: 0;
  display: block;
  width: auto;
  max-width: none;
  height: 100%;
  transform: translateX(-50%);
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
}
.finish:not([data-cutout]) .finish__media::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(0deg, rgb(20 20 18 / 0.5) 0%, rgb(20 20 18 / 0.12) 34%, rgb(20 20 18 / 0) 55%);
  pointer-events: none;
}
.finish[data-cutout] .finish__img {
  inset: 14% 8% 30%;
  transform: scale(0.6);
  transform-origin: 50% 100%;
  transition: transform 800ms var(--fe);
}
.finish[data-cutout][data-active] .finish__img {
  transform: none;
}
.finish[data-cutout] .finish__img img {
  left: 0;
  width: 100%;
  transform: none;
  object-fit: contain;
  object-position: 50% 100%;
  -webkit-mask-image: none;
  mask-image: none;
}
```

=== src/styles/about-story.css (dòng 755,910: media queries)
```
    font-size: 11px;
    line-height: 1.45;
  }

  /* Finale */

  .st-finale__content {
    right: var(--st-pad-x);
    bottom: clamp(48px, 8svh, 96px);
    left: var(--st-pad-x);
  }

  .st-finale__title {
    font-size: clamp(36px, 7.5vw, 64px);
    line-height: 1.08;
  }

  .st-finale__text {
    max-width: 32em;
    margin-top: 20px;
    font-size: 16px;
    line-height: 1.7;
  }
}

/* ==========================================================
   F. SMALL PHONES
   ========================================================== */

@media (max-width: 479px) {
  .st-story {
    --st-pad-x: 24px;
    --st-pad-y: 56px;
  }

  .st-block__label {
    font-size: 11px;
  }

  .st-block__title {
    font-size: clamp(30px, 8vw, 38px);
  }

  .st-block__body {
    font-size: 15px;
  }

  .st-gallery__caption {
    font-size: 11px;
  }

  .st-finale__title {
    font-size: clamp(34px, 9vw, 46px);
  }

  .st-finale__text {
    font-size: 15px;
  }
}

/* ==========================================================
   G. REDUCED MOTION
   ========================================================== */

@media (prefers-reduced-motion: reduce) {
  /* Opening */

  /* Still images */

  .st-split__layer {
    opacity: 0;
    transform: none;
    transition: none;
  }

  .st-split__layer[data-active="true"] {
    opacity: 1;
    transform: none;
    transition: none;
  }

  /* Original typography */

  .st-block__content[data-st-wait] .st-text {
    opacity: 1;
  }

  .st-text[data-st-split] .st-source {
    position: static;
    display: inline;
    width: auto;
    height: auto;
    margin: 0;
    padding: 0;
    overflow: visible;
    clip-path: none;
    white-space: normal;
  }

  .st-lines,
  .st-lines[data-st-mode="measure"],
  .st-lines[data-st-mode="enter"],
  .st-lines[data-st-mode="ready"] {
    display: none;
  }

  .st-lines[data-st-mode="enter"] .st-line__in {
    animation: none;
    opacity: 1;
    transform: none;
  }

  /* Gallery */

  .st-gallery__media {
    transform: none;
    will-change: auto;
  }

  /* Finale */

  .st-finale {
    height: 100svh;
  }

  .st-finale__stage {
    position: relative;
    top: auto;
    height: 100svh;
  }

  .st-finale__half,
  .st-finale__half--l,
  .st-finale__half--r {
    transform: none;
    will-change: auto;
  }

  .st-finale__half--l .st-finale__canvas {
    transform: translateX(0);
  }

  .st-finale__half--r .st-finale__canvas {
    transform: translateX(-50%);
  }

  .st-finale__shade,
  .st-finale__content {
    opacity: 1;
  }
}

/* ==========================================================
   F. CLOSING: VALUES AND THE WAY TO THE COLLECTIONS (page.tsx)
   Light words over a slow, blurred bamboo film.
   ========================================================== */
```
