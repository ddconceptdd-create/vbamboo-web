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
  /** The same shot on other grounds: html[data-ground] picks one of them before the first paint. */
  grounds?: string[];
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
  slot = 0,
}: {
  p: CardProduct;
  locale: Locale;
  delay?: number;
  sizes?: string;
  priority?: boolean;
  /** Place in the grid, 0–2: neighbours never share a ground. */
  slot?: number;
}) {
  const href = `/${locale}/products/${p.slug}`;
  const cutout = p.imageStyle !== 'photo';
  // An alternate at index i + 1 is visible when (ground + slot) % 3 === i + 1.
  const grounds = (p.grounds ?? []).flatMap((src, i) =>
    src && src !== p.image ? [{ src, showOn: (i + 1 - slot + 3) % 3 }] : [],
  );
  const hideOn = grounds.map(({ showOn }) => showOn).join(' ');
  // A white studio background (JPEG) melts into the plaster wall; transparent cut-outs sit on it as they are.
  const whiteBg = cutout && !!p.image && /\.jpe?g$/i.test(p.image);
  const line1 = p.eyebrow ?? p.collectionName ?? categoryLabel(p.category, locale, true);
  const line3 = p.typeLabel || categoryLabel(p.category, locale, true);
  return (
    <article className="product-card" data-reveal style={{ '--d': `${delay}ms` } as React.CSSProperties}>
      <Link href={href} className="product-image" tabIndex={-1} aria-hidden="true" data-lifestyle={p.hoverImage ? '' : undefined}>
        <span className={`studio-image${cutout ? ' studio-image--cutout' : ''}${whiteBg ? ' studio-image--white' : ''}`}>
          {p.image && (
            <Image
              src={p.image}
              alt=""
              fill
              sizes={sizes}
              priority={priority && !grounds.length}
              loading={grounds.length ? 'lazy' : undefined}
              data-hide-on={hideOn || undefined}
            />
          )}
          {grounds.map(({ src, showOn }) => (
            <Image key={src} src={src} alt="" fill sizes={sizes} loading="lazy" data-show-on={showOn} />
          ))}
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
