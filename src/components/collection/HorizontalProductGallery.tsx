'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import CollectionProductCard from './CollectionProductCard';
import { gsap, prefersReducedMotion } from './motion';
import type { ExperienceLabels, ExperienceProduct } from './types';

type Props = {
  products: ExperienceProduct[];
  label: string;
  /** Where the gallery was left (px), e.g. when coming back from a product page. */
  initial: number;
  onPosition: (left: number) => void;
  labels: Pick<ExperienceLabels, 'drag' | 'prevPiece' | 'nextPiece'>;
};

const two = (n: number) => String(n).padStart(2, '0');

/**
 * The pieces of one collection in a row. It is a native horizontal scroller
 * (touch, trackpad and keyboard work by themselves); the mouse can also hold and
 * drag it, with a light glide on release. A drag never opens a product.
 */
export default function HorizontalProductGallery({ products, label, initial, onPosition, labels }: Props) {
  const track = useRef<HTMLUListElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  const [activeProductIndex, setIndex] = useState(0);
  const [edge, setEdge] = useState({ start: true, end: false, fits: false });
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ down: false, moved: false, x: 0, left: 0, v: 0, lastX: 0, lastT: 0 });

  /** Scroll positions at which each card lines up with the left edge. */
  const stops = useCallback(() => {
    const el = track.current;
    if (!el) return [0];
    const max = el.scrollWidth - el.clientWidth;
    const first = (el.children[0] as HTMLElement | undefined)?.offsetLeft ?? 0;
    return [...el.children].map((c) => Math.min(max, (c as HTMLElement).offsetLeft - first));
  }, []);

  const read = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const left = el.scrollLeft;
    const p = max > 1 ? Math.min(1, Math.max(0, left / max)) : 0;
    const share = max > 1 ? el.clientWidth / el.scrollWidth : 1;
    if (bar.current) {
      bar.current.style.width = `${share * 100}%`;
      bar.current.style.transform = `translateX(${share < 1 ? (p * (1 - share) * 100) / share : 0}%)`;
    }
    const s = stops();
    let i = 0;
    s.forEach((x, k) => {
      if (Math.abs(x - left) < Math.abs(s[i] - left)) i = k;
    });
    if (max > 1 && left >= max - 2) i = s.length - 1;
    setIndex(i);
    setEdge((e) => {
      const n = { start: left <= 2, end: left >= max - 2, fits: max <= 2 };
      return e.start === n.start && e.end === n.end && e.fits === n.fits ? e : n;
    });
  }, [stops]);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el || initial <= 0) return;
    el.style.scrollSnapType = 'none';
    el.scrollLeft = initial;
    const f = requestAnimationFrame(() => {
      el.style.scrollSnapType = '';
    });
    return () => cancelAnimationFrame(f);
    // only where it was left; afterwards the visitor moves it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => {
      ro.disconnect();
      tween.current?.kill();
    };
  }, [read]);

  const stopGlide = () => {
    if (!tween.current) return;
    tween.current.kill();
    tween.current = null;
    if (track.current) track.current.style.scrollSnapType = '';
  };

  const glide = useCallback((to: number, duration = 0.8) => {
    const el = track.current;
    if (!el) return;
    tween.current?.kill();
    if (prefersReducedMotion()) {
      el.scrollLeft = to;
      return;
    }
    el.style.scrollSnapType = 'none';
    tween.current = gsap.to(el, {
      scrollLeft: to,
      duration,
      ease: 'power3.out',
      onComplete: () => {
        tween.current = null;
        el.style.scrollSnapType = '';
      },
    });
  }, []);

  const step = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const left = el.scrollLeft;
    const s = stops();
    const to = dir > 0 ? s.find((x) => x > left + 8) : [...s].reverse().find((x) => x < left - 8);
    if (to != null) glide(to);
  };

  /* Mouse only: touch and pen use the native scroll. */
  const onPointerDown = (e: React.PointerEvent) => {
    const el = track.current;
    drag.current.moved = false;
    if (!el || e.pointerType !== 'mouse' || e.button !== 0) return;
    stopGlide();
    drag.current = { down: true, moved: false, x: e.clientX, left: el.scrollLeft, v: 0, lastX: e.clientX, lastT: e.timeStamp };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const el = track.current;
    const d = drag.current;
    if (!el || !d.down) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      d.moved = true;
      el.setPointerCapture(e.pointerId);
      el.style.scrollSnapType = 'none';
      setDragging(true);
    }
    el.scrollLeft = d.left - dx;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) {
      d.v = 0.7 * ((e.clientX - d.lastX) / dt) + 0.3 * d.v; // px per ms
      d.lastX = e.clientX;
      d.lastT = e.timeStamp;
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const el = track.current;
    const d = drag.current;
    if (!el || !d.down) return;
    d.down = false;
    if (!d.moved) return;
    setDragging(false);
    const v = e.timeStamp - d.lastT > 80 ? 0 : d.v;
    const aim = el.scrollLeft - v * 260;
    const s = stops();
    glide(
      s.reduce((a, b) => (Math.abs(b - aim) < Math.abs(a - aim) ? b : a), s[0]),
      0.9,
    );
  };

  return (
    <div className="cine-gallery" data-fits={edge.fits || undefined}>
      <ul
        ref={track}
        className="cine-gallery__track"
        data-dragging={dragging || undefined}
        aria-label={label}
        onScroll={(e) => {
          read();
          onPosition(e.currentTarget.scrollLeft);
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDragStart={(e) => e.preventDefault()}
        onWheel={stopGlide}
        onClickCapture={(e) => {
          if (!drag.current.moved) return;
          e.preventDefault();
          e.stopPropagation();
          drag.current.moved = false;
        }}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
          e.preventDefault();
          e.stopPropagation();
          const links = [...(track.current?.querySelectorAll<HTMLElement>('a') ?? [])];
          const to = links[links.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowRight' ? 1 : -1)];
          if (!to) return;
          to.focus({ preventScroll: true });
          glide(stops()[links.indexOf(to)] ?? 0);
        }}
      >
        {products.map((p, i) => (
          <li key={p.slug} data-card>
            <CollectionProductCard p={p} eager={i < 3} />
          </li>
        ))}
      </ul>
      <div className="cine-gallery__bar" data-controls>
        <span className="cine-gallery__count" aria-hidden="true">
          {two(activeProductIndex + 1)} / {two(products.length)}
        </span>
        <span className="cine-gallery__line" aria-hidden="true">
          <span ref={bar} />
        </span>
        <span className="cine-gallery__hint">{labels.drag}</span>
        <button type="button" data-step="-1" onClick={() => step(-1)} disabled={edge.start} aria-label={labels.prevPiece}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
            <path d="M21 12H4M10 5.5 3.5 12l6.5 6.5" />
          </svg>
        </button>
        <button type="button" data-step="1" onClick={() => step(1)} disabled={edge.end} aria-label={labels.nextPiece}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
            <path d="M3 12h17M14 5.5l6.5 6.5-6.5 6.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
