'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Dict } from '@/i18n';
import type { ShowcaseProduct } from '@/lib/content';

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** Every product as a small cut-out: scrolls sideways, keeps the active one in view. */
export default function ProductThumbnailNavigation({
  products,
  active,
  start,
  onScroll,
  onChoose,
  onStep,
  dict,
}: {
  products: ShowcaseProduct[];
  active: number;
  /** Scroll position to come back to (-1: bring the active one into view). */
  start: number;
  onScroll: (x: number) => void;
  onChoose: (index: number) => void;
  onStep: (dir: 1 | -1) => void;
  dict: Dict['showcase'];
}) {
  const track = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const [edges, setEdges] = useState({ prev: false, next: false });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ prev: el.scrollLeft > 2, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    onScroll(el.scrollLeft);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onScroll only writes a ref
  }, []);

  useLayoutEffect(() => {
    const el = track.current;
    const item = el?.children[active] as HTMLElement | undefined;
    if (!el || !item) return;
    const arriving = first.current;
    first.current = false;
    if (arriving && start >= 0) {
      el.scrollLeft = start;
      return;
    }
    // Only the strip itself scrolls (scrollIntoView could move the page).
    const left = item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2;
    el.scrollTo({ left, behavior: arriving || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start only counts on arrival
  }, [active]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener('scroll', measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, [measure]);

  return (
    <div className="sc-nav">
      <button type="button" className="sc-nav__arrow sc-nav__arrow--prev" aria-label={dict.prev} onClick={() => onStep(-1)}>
        <Arrow d="M19 12H5M11 6l-6 6 6 6" />
      </button>
      <div ref={track} className="sc-nav__track" role="group" aria-label={dict.thumbs} data-prev={edges.prev || undefined} data-next={edges.next || undefined}>
        {products.map((p, i) => (
          <button key={p.slug} type="button" className="sc-nav__item" aria-current={i === active ? 'true' : undefined} aria-label={p.title} title={p.title} onClick={() => onChoose(i)}>
            {p.picture && (
              // eslint-disable-next-line @next/next/no-img-element -- 144 px WebP thumbnail
              <img src={p.picture.thumb} alt="" loading="lazy" decoding="async" draggable={false} data-kind={p.picture.kind} style={p.picture.kind === 'photo' ? { objectPosition: p.picture.focus } : undefined} />
            )}
          </button>
        ))}
      </div>
      <button type="button" className="sc-nav__arrow sc-nav__arrow--next" aria-label={dict.next} onClick={() => onStep(1)}>
        <Arrow d="M5 12h14M13 6l6 6-6 6" />
      </button>
    </div>
  );
}
