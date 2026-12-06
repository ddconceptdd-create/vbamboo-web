'use client';

import { useEffect, useMemo, useRef } from 'react';

/**
 * Reading focus: the sentence nearest the middle of the screen is at full strength, and the
 * ones the reader has already passed fade back (the ones still to come stay a little clearer).
 * It follows the scroll in both directions; nothing is locked or slowed. Used inside a <p>.
 * Reduced motion: every sentence stays at full strength.
 */
export default function FocusText({ text, floorPast = 0.2, floorNext = 0.42 }: { text: string; floorPast?: number; floorNext?: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const parts = useMemo(() => text.split(/(?<=[.!?…])\s+/).filter(Boolean), [text]);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const spans = Array.from(el.querySelectorAll<HTMLElement>('.ft__s'));
    let raf = 0;
    let live = false;
    const paint = () => {
      raf = 0;
      const h = window.innerHeight;
      const focus = h * 0.5;
      for (const s of spans) {
        const r = s.getBoundingClientRect();
        const d = (r.top + r.height / 2 - focus) / (h * 0.5); // < 0 already passed, > 0 still to come
        const floor = d < 0 ? floorPast : floorNext;
        const span = d < 0 ? 0.5 : 0.75; // distance (in half-screens) at which the floor is reached
        const k = Math.min(1, Math.max(0, (Math.abs(d) - 0.12) / span));
        s.style.opacity = String(1 - (1 - floor) * k * k * (3 - 2 * k));
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !live) {
          live = true;
          window.addEventListener('scroll', kick, { passive: true });
          window.addEventListener('resize', kick);
          kick();
        } else if (!e.isIntersecting && live) {
          live = false;
          window.removeEventListener('scroll', kick);
          window.removeEventListener('resize', kick);
        }
      },
      { rootMargin: '60% 0px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      if (raf) cancelAnimationFrame(raf);
      for (const s of spans) s.style.opacity = '';
    };
  }, [parts, floorPast, floorNext]);

  return (
    <span ref={box} className="ft">
      {parts.map((s, i) => (
        <span key={i} className="ft__s">
          {s}
          {i < parts.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  );
}
