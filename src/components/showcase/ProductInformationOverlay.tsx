'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';
import type { Dict } from '@/i18n';
import type { ShowcaseProduct } from '@/lib/content';
import { MOVE } from './ProductHorizontalCarousel';

const fmt = (n: number) => n.toLocaleString('en-US').replace(/,/g, ' ');
const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';

/**
 * Collection and name, top left. The old and the new name stand side by side in one clipped strip
 * that slides in step with the pieces. The name is a real link to the product page.
 */
export function ProductTitle({
  product,
  previous,
  dir,
  run,
  href,
  onOpen,
}: {
  product: ShowcaseProduct;
  previous: ShowcaseProduct | null;
  dir: 1 | -1;
  run: number;
  href: string;
  onOpen: (e: React.MouseEvent) => void;
}) {
  const strip = useRef<HTMLSpanElement>(null);
  const old = previous && previous.slug !== product.slug ? previous : null;
  useLayoutEffect(() => {
    const el = strip.current;
    if (!run || !el || el.children.length < 2) return;
    const far = `translate3d(${-(el.children[1] as HTMLElement).offsetLeft}px,0,0)`;
    const home = 'translate3d(0,0,0)';
    const end = dir > 0 ? far : home;
    const a = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? el.animate([{ opacity: 0, transform: end }, { opacity: 1, transform: end }], { duration: 250, fill: 'forwards' })
      : el.animate([{ transform: dir > 0 ? home : far }, { transform: end }], { duration: MOVE, easing: EASE, fill: 'forwards' });
    return () => a.cancel(); // the old name is gone: the new one stands at the start
  }, [run, dir, old]);

  const name = (
    <Link key={product.slug} href={href} prefetch={false} className="sc-title__name" onClick={onOpen}>
      {product.title}
    </Link>
  );
  const gone = old && (
    <span key={old.slug} className="sc-title__name" aria-hidden="true">
      {old.title}
    </span>
  );
  return (
    <div className="sc-title">
      <p className="sc-title__collection" key={product.collection}>
        {product.collection}
      </p>
      <h2 className="sc-title__frame">
        <span ref={strip} className="sc-title__strip">
          {dir > 0 ? [gone, name] : [name, gone]}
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
            {facts.map((f) => (
              <div key={f.k} data-fact={f.k}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          {size && (
            <dl className="sc-info__size">
              {[dict.width, dict.depth, dict.height].map((label, i) => (
                <div key={label}>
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
