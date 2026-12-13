'use client';

import { useLayoutEffect, useRef } from 'react';
import type { Dict } from '@/i18n';
import type { ShowcaseProduct } from '@/lib/content';

/** Scroll position of the strip, to come back to. */
export function thumbPositions(root: ParentNode | null): number[] {
  const track = root?.querySelector<HTMLElement>('.sc-nav__track');
  return track ? [track.scrollLeft] : [];
}

/**
 * Every product of the current group as a small cut-out, in one centred strip that scrolls
 * sideways and keeps the active one in view.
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
  /** Scroll position to come back to (empty: bring the active one into view). */
  start: number[];
  onChoose: (index: number) => void;
  dict: Dict['showcase'];
}) {
  const track = useRef<HTMLDivElement>(null);
  const lastActive = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = track.current;
    const item = el?.querySelector<HTMLElement>('[aria-current]');
    if (!el || !item || lastActive.current === active) return;
    const arriving = lastActive.current === null;
    lastActive.current = active;

    // Older sessions saved two strips; only a single position can be restored.
    if (arriving && start.length === 1 && Number.isFinite(start[0])) {
      el.scrollLeft = start[0] ?? 0;
      return;
    }

    // Only the strip scrolls (scrollIntoView could move the page).
    const left = el.scrollLeft + item.getBoundingClientRect().left - el.getBoundingClientRect().left - (el.clientWidth - item.offsetWidth) / 2;
    const instant = arriving || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left, behavior: instant ? 'instant' : 'smooth' });
  }, [active, start]);

  return (
    <div className="sc-nav" role="group" aria-label={dict.thumbs}>
      <div ref={track} className="sc-nav__track">
        {products.map((p, i) => (
          <button
            key={p.slug}
            type="button"
            className="sc-nav__item"
            aria-current={i === active ? 'true' : undefined}
            aria-label={p.title}
            title={p.title}
            onClick={() => onChoose(i)}
          >
            {p.picture && (
              // eslint-disable-next-line @next/next/no-img-element -- 144 px WebP thumbnail
              <img
                src={p.picture.thumb}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
                data-kind={p.picture.kind}
                style={p.picture.kind === 'photo' ? { objectPosition: p.picture.focus } : undefined}
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
