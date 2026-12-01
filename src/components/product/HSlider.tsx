'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Horizontal slider: native scroll with snap (touch swipe, trackpad, keyboard), mouse drag,
 * arrows that glide one tile, and a thin progress line. No scroll hijacking.
 */
export default function HSlider({ children, labels }: { children: ReactNode; labels: { prev: string; next: string; region: string } }) {
  const track = useRef<HTMLUListElement>(null);
  const [state, setState] = useState({ start: true, end: false, progress: 0 });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setState({ start: el.scrollLeft <= 4, end: el.scrollLeft >= max - 4, progress: max > 0 ? el.scrollLeft / max : 1 });
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    // Mouse drag (touch and trackpads already scroll natively)
    let down = false;
    let moved = false;
    let x0 = 0;
    let s0 = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true;
      moved = false;
      x0 = e.clientX;
      s0 = el.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 6) {
        moved = true;
        el.dataset.dragging = '';
      }
      if (moved) el.scrollLeft = s0 - dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      if (moved) {
        delete el.dataset.dragging;
        // settle on the nearest tile
        const tile = el.querySelector<HTMLElement>('li');
        if (tile) {
          const step = tile.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0');
          el.scrollTo({ left: Math.round(el.scrollLeft / step) * step, behavior: 'smooth' });
        }
      }
    };
    // A drag is not a click (the tiles open the lightbox on click)
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('click', onClick, true);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('click', onClick, true);
    };
  }, []);

  const go = (dir: 1 | -1) => {
    const el = track.current;
    const tile = el?.querySelector<HTMLElement>('li');
    if (!el || !tile) return;
    const step = tile.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * step, behavior: still ? 'auto' : 'smooth' });
  };

  return (
    <div className="hslider">
      <ul ref={track} className="hslider__track" tabIndex={0} aria-label={labels.region}>
        {children}
      </ul>
      <div className="hslider__bar">
        <span className="hslider__progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.max(0.08, state.progress)})` }} />
        </span>
        <button type="button" className="hslider__btn" onClick={() => go(-1)} disabled={state.start} aria-label={labels.prev}>
          ←
        </button>
        <button type="button" className="hslider__btn" onClick={() => go(1)} disabled={state.end} aria-label={labels.next}>
          →
        </button>
      </div>
    </div>
  );
}
