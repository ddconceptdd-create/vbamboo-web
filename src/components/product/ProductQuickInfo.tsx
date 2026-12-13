import type { ReactNode } from 'react';
import type { Option } from '@/components/ProductConfigurator';
import { getDict, type Locale } from '@/i18n';
import type { Product } from '@/lib/content';

type Props = {
  locale: Locale;
  slug: string;
  name: string;
  typeText: string;
  designer: string;
  dims: Product['dimensions'] | null;
  /** Edition photos, used when the product has no colour swatches. */
  editions: { name: string; image: string; bg: string }[];
  /** Where a swatch leads: the versions section, when the page has one. */
  versionsHref: string | null;
  finishes: Option[];
  fabrics: Option[];
  button: ReactNode;
};

const fmt = (n: number) => n.toLocaleString('en-US').replace(/,/g, ' ');

/**
 * The essentials beside the design story, as in Karimoku Case and Carl Hansen: name, type,
 * size, versions and the enquiry, so a visitor sees them without scrolling to the end.
 * Only lines with data are shown; nothing is invented.
 */
export default function ProductQuickInfo({ locale, slug, name, typeText, designer, dims, editions, versionsHref, finishes, fabrics, button }: Props) {
  const dp = getDict(locale).product;
  const overall = dims && dims.width && dims.depth && dims.height ? `${fmt(dims.width)} × ${fmt(dims.depth)} × ${fmt(dims.height)} ${dp.mm}` : null;
  // colour swatches first (the leather or fabric itself); the edition photos otherwise
  const swatches = [...finishes, ...fabrics]
    .filter((v) => v.name && (v.swatchColor || v.swatchImage))
    .map((v) => ({ name: v.name, style: v.swatchColor ? { backgroundColor: v.swatchColor } : { backgroundImage: `url("${v.swatchImage}")` }, photo: false }));
  const versions = swatches.length
    ? swatches
    : editions
        .filter((e) => e.name && e.image)
        .map((e) => ({ name: e.name, style: { backgroundColor: e.bg || undefined, backgroundImage: `url("${e.image}")` }, photo: true }));
  const first = versions[0];

  return (
    <>
      {name && <p className="pq-name ed-title">{name}</p>}
      <dl className="pq-list">
        {typeText && (
          <div>
            <dt>{dp.typeLabel}</dt>
            <dd>{typeText}</dd>
          </div>
        )}
        {designer && (
          <div>
            <dt>{dp.designerLabel}</dt>
            <dd>{designer}</dd>
          </div>
        )}
        {overall && (
          <div>
            <dt>{dp.overall}</dt>
            <dd>{overall}</dd>
          </div>
        )}
        {dims?.seatHeight ? (
          <div>
            <dt>{dp.quick.seatHeight}</dt>
            <dd>
              {fmt(dims.seatHeight)} {dp.mm}
            </dd>
          </div>
        ) : null}
        {first && (
          <div>
            <dt>{dp.nav.versions}</dt>
            <dd>
              <div className="pq-swatches">
                {versions.map((v, i) => {
                  const cls = `pq-swatch${v.photo ? ' pq-swatch--photo' : ''}`;
                  return versionsHref ? (
                    <a key={i} href={versionsHref} className={cls} title={v.name} aria-label={v.name} style={v.style} />
                  ) : (
                    <span key={i} className={cls} title={v.name} role="img" aria-label={v.name} style={v.style} />
                  );
                })}
              </div>
              <small className="pq-caption">
                {first.name}
                {versions.length > 1 && ` +${versions.length - 1}`}
              </small>
            </dd>
          </div>
        )}
      </dl>
      <div className="pq-actions">
        {button}
        <a className="link-line" href={`/${locale}/quote?product=${slug}&drawings=yes`}>
          {dp.requestDrawings}
        </a>
        <a className="link-line" href="#size">
          {dp.fullSpecs} <span className="arrow" aria-hidden="true">↓</span>
        </a>
      </div>
    </>
  );
}
