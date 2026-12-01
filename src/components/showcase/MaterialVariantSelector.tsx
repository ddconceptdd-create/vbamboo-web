'use client';

import type { ShowcaseProduct } from '@/lib/content';

/** The piece's material editions. Choosing one swaps the picture; it travels on to the product page. */
export default function MaterialVariantSelector({
  product,
  active,
  onChoose,
  label,
}: {
  product: ShowcaseProduct;
  active: string | null;
  onChoose: (key: string) => void;
  label: string;
}) {
  return (
    <div className="variants" role="group" aria-label={label}>
      <p className="variants__label">{label}</p>
      <ul>
        {product.variants.map((v) => {
          const pic = v.picture ?? product.picture;
          return (
            <li key={v.key}>
              <button type="button" aria-pressed={v.key === active} onClick={() => onChoose(v.key)}>
                <span className="variants__chip" style={v.colour ? { backgroundColor: v.colour } : undefined} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 144 px WebP thumbnail */}
                  {!v.colour && pic && <img src={pic.thumb} alt="" loading="lazy" decoding="async" data-kind={pic.kind} />}
                </span>
                <span className="variants__name">{v.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
