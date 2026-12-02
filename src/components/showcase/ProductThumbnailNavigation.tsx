'use client';

import { useLayoutEffect, useRef } from 'react';
import type { Dict } from '@/i18n';
import type { ShowcaseProduct } from '@/lib/content';

/** The element that actually scrolls: each strip on wide screens, the whole row on phones. */
const scroller = (item: HTMLElement) => {
  const row = item.closest<HTMLElement>('.sc-nav');
  return row && getComputedStyle(row).overflowX !== 'visible' ? row : (item.parentElement as HTMLElement);
};

/** Scroll positions of the row and its strips, to come back to. */
export const thumbPositions = (root: ParentNode | null) =>
  root ? [...root.querySelectorAll<HTMLElement>('.sc-nav, .sc-nav__track')].map((el) => el.scrollLeft) : [];

/**
 * Every product as a small cut-out, half of them on either side of the wordmark (all on one side
 * when there are fewer than five). Each strip scrolls sideways and keeps the active one in view.
 */
export default function ProductThumbnailNavigation({
  products,
  active,
  start,
  onChoose,
  dict,
}: {
  products: ShowcaseProduct[];
  active: number;
  /** Scroll positions to come back to (empty: bring the active one into view). */
  start: number[];
  onChoose: (index: number) => void;
  dict: Dict['showcase'];
}) {
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const half = products.length < 5 ? products.length : Math.ceil(products.length / 2);

  useLayoutEffect(() => {
    const el = root.current;
    const item = el?.querySelector<HTMLElement>('[aria-current]');
    if (!el || !item) return;
    const arriving = first.current;
    first.current = false;
    if (arriving && start.length) {
      [el, ...el.querySelectorAll<HTMLElement>('.sc-nav__track')].forEach((x, i) => (x.scrollLeft = start[i] ?? 0));
      return;
    }
    // Only the strip itself scrolls (scrollIntoView could move the page).
    const box = scroller(item);
    const left = box.scrollLeft + item.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - item.offsetWidth) / 2;
    box.scrollTo({ left, behavior: arriving || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start only counts on arrival
  }, [active]);

  const strip = (from: number, to: number, side: 'left' | 'right') => (
    <div className="sc-nav__track" data-side={side}>
      {products.slice(from, to).map((p, k) => {
        const i = from + k;
        return (
          <button key={p.slug} type="button" className="sc-nav__item" aria-current={i === active ? 'true' : undefined} aria-label={p.title} title={p.title} onClick={() => onChoose(i)}>
            {p.picture && (
              // eslint-disable-next-line @next/next/no-img-element -- 144 px WebP thumbnail
              <img src={p.picture.thumb} alt="" loading="lazy" decoding="async" draggable={false} data-kind={p.picture.kind} style={p.picture.kind === 'photo' ? { objectPosition: p.picture.focus } : undefined} />
            )}
          </button>
        );
      })}
    </div>
  );
  return (
    <div ref={root} className="sc-nav" role="group" aria-label={dict.thumbs}>
      {strip(0, half, 'left')}
      {half < products.length && strip(half, products.length, 'right')}
    </div>
  );
}
