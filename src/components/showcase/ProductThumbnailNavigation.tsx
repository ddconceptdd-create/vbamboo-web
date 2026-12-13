'use client';

import { useLayoutEffect, useRef } from 'react';
import type { Dict } from '@/i18n';
import type { ShowcaseProduct } from '@/lib/content';

export function thumbPositions(root: ParentNode | null): number[] {
  const track = root?.querySelector<HTMLElement>('.sc-nav__track');
  return track ? [track.scrollLeft] : [];
}

export default function ProductThumbnailNavigation({ products, active, start, onChoose, dict }: {
  products: ShowcaseProduct[];
  active: number;
  start: number[];
  onChoose: (index: number, dir?: 1 | -1) => void;
  dict: Dict['showcase'];
}) {
  const track = useRef<HTMLDivElement>(null);
  const last = useRef<number | null>(null);
  const drag = useRef<{ id: number; x: number; left: number } | null>(null);
  const moved = useRef(false);

  useLayoutEffect(() => {
    const el = track.current;
    const item = el?.querySelector<HTMLButtonElement>('[aria-current]');
    if (!el || !item) return;
    const arrived = last.current === null;
    const changed = last.current !== active;
    last.current = active;
    const center = (smooth: boolean) => {
      const left = item.offsetLeft + (item.offsetWidth - el.clientWidth) / 2;
      el.scrollTo({ left, behavior: smooth ? 'smooth' : 'instant' });
    };
    if (changed && el.contains(document.activeElement)) item.focus({ preventScroll: true });
    if (arrived && start.length === 1 && Number.isFinite(start[0])) {
      el.scrollLeft = start[0];
    } else if (changed) {
      center(!arrived && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== width) {
        width = el.clientWidth;
        center(false);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [active, start]);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const dx = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientWidth : 1);
      const old = el.scrollLeft;
      el.scrollLeft += dx;
      if (el.scrollLeft !== old && e.cancelable) e.preventDefault();
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    e.stopPropagation();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    onChoose((active + dir + products.length) % products.length, dir);
  };

  return (
    <div className="sc-nav" role="group" aria-label={dict.thumbs}>
      <div
        ref={track}
        className="sc-nav__track"
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          moved.current = false;
          if (e.pointerType === 'mouse' && e.button === 0) {
            drag.current = { id: e.pointerId, x: e.clientX, left: e.currentTarget.scrollLeft };
          }
        }}
        onPointerMove={(e) => {
          const p = drag.current;
          if (!p || e.pointerId !== p.id || !(e.buttons & 1)) return;
          const dx = e.clientX - p.x;
          if (!moved.current && Math.abs(dx) < 5) return;
          moved.current = true;
          e.currentTarget.setPointerCapture(p.id);
          e.currentTarget.scrollLeft = p.left - dx;
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onClickCapture={(e) => {
          if (moved.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {products.map((p, i) => (
          <button
            key={p.slug}
            type="button"
            className="sc-nav__item"
            tabIndex={i === active ? 0 : -1}
            aria-current={i === active ? 'true' : undefined}
            aria-label={p.title}
            title={p.title}
            onClick={() => onChoose(i)}
          >
            {p.picture && (
              // eslint-disable-next-line @next/next/no-img-element -- prebuilt thumbnail
              <img src={p.picture.thumb} alt="" loading="lazy" decoding="async" draggable={false}
                data-kind={p.picture.kind} style={p.picture.kind === 'photo' ? { objectPosition: p.picture.focus } : undefined} />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}