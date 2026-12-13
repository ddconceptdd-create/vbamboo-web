'use client';

import Link from 'next/link';
import type { Dict } from '@/i18n';
import type { ShowcaseProduct } from '@/lib/content';

const fmt = (n: number) => n.toLocaleString('en-US').replace(/,/g, ' ');
export function ProductTitle({ product, href, onOpen }: {
  product: ShowcaseProduct;
  href: string;
  onOpen: (e: React.MouseEvent) => void;
}) {
  return (
    <div className="sc-title">
      <p className="sc-title__collection" key={product.collection}>{product.collection}</p>
      <h2 className="sc-title__frame">
        <span className="sc-title__strip" key={product.slug}>
          <Link href={href} prefetch={false} className="sc-title__name" onClick={onOpen}>
            {product.title}
          </Link>
        </span>
      </h2>
    </div>
  );
}

/** Beside the piece: code, price and size at rest; its description while the piece is held. */
export default function ProductInformationOverlay({
  product,
  previous,
  href,
  onOpen,
  onIntent,
  dict,
  children,
}: {
  product: ShowcaseProduct;
  previous: ShowcaseProduct | null;
  href: string;
  onOpen: (e: React.MouseEvent) => void;
  onIntent: () => void;
  dict: Dict['showcase'];
  /** Previous / next, under the facts. */
  children: React.ReactNode;
}) {
  const layer = (p: ShowcaseProduct, state?: 'in' | 'out') => {
    const size = p.size;
    const facts = [
      { k: 'code', label: dict.code, value: p.code },
      { k: 'price', label: dict.price, value: p.price },
      { k: 'type', label: dict.type, value: p.type },
      { k: 'material', label: dict.material, value: p.materials.join('\n') },
    ].filter((f) => f.value);
    return (
      <div key={p.slug} className="sc-info__layer" data-state={state} aria-hidden={state === 'out' || undefined}>
        <div className="sc-info__facts">
          <dl>
            {facts.map((f, i) => (
              <div key={f.k} data-fact={f.k} style={{ '--i': i } as React.CSSProperties}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          {size && (
            <dl className="sc-info__size">
              {[dict.width, dict.depth, dict.height].map((label, i) => (
                <div key={label} style={{ '--i': facts.length + i } as React.CSSProperties}>
                  <dt>{label}</dt>
                  <dd>{fmt(size[i])} mm</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="sc-info__story">
          {p.story.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
          {p.storyMissing && <p className="sc-info__missing">{dict.storyMissing}</p>}
          {p.price && <p>{p.price}</p>}
        </div>
      </div>
    );
  };
  return (
    <div className="sc-info">
      <div className="sc-info__layers">
        {previous && previous.slug !== product.slug && layer(previous, 'out')}
        {layer(product, 'in')}
      </div>
      <div className="sc-info__row">
        <Link href={href} className="sc-info__link" prefetch={false} onClick={onOpen} onPointerEnter={onIntent} onFocus={onIntent}>
          {dict.view}
          <span aria-hidden="true">→</span>
        </Link>
        {children}
      </div>
    </div>
  );
}