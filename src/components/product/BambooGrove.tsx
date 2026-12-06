'use client';

import { useEffect, useRef } from 'react';

/**
 * A bamboo grove behind the left half of the "Form" section: three layers of canes that slide at
 * three speeds as the page scrolls (far slowly, near quickly), so the grove reads in depth. It stays
 * on screen while the section passes (sticky layer) and fades out before the piece on the right,
 * whose side stays still. With reduced motion the grove stands still.
 */
export default function BambooGrove() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    const section = layer?.parentElement;
    if (!layer || !section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let seen = false;
    const frame = () => {
      raf = 0;
      const y = -section.getBoundingClientRect().top;
      layer.style.setProperty('--gy', `${Math.round(y)}px`);
    };
    const request = () => {
      if (seen && !raf) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      request();
    });
    io.observe(section);
    window.addEventListener('scroll', request, { passive: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', request);
    };
  }, []);
  return (
    <div ref={ref} className="grove" aria-hidden="true">
      <span className="grove__layer grove__layer--far" />
      <span className="grove__layer grove__layer--mid" />
      <span className="grove__layer grove__layer--near" />
    </div>
  );
}
