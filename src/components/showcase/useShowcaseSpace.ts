'use client';

import { useEffect } from 'react';

/**
 * The room around the piece on the dark showcase:
 *  - the spotlight drifts after the cursor (--mx, --my), slowly, mouse only;
 *  - scrolling away gives depth (--sp, 0 → 1): the piece recedes faster than the wordmark behind it;
 *  - while the showcase is under it, the site header turns dark too (html[data-header-dark]).
 * Nothing runs while the showcase is off screen; with reduced motion the light stays put and nothing moves on scroll.
 */
export function useShowcaseSpace(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const html = document.documentElement;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let seen = true;
    let raf = 0;
    let [mx, my, tx, ty] = [0.6, 0.34, 0.6, 0.34];

    const frame = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const header = parseFloat(getComputedStyle(html).getPropertyValue('--header-h')) || 60;
      // the header is dark while the showcase is still under it
      if (r.bottom > header + 1) html.setAttribute('data-header-dark', '');
      else html.removeAttribute('data-header-dark');
      if (still) return;
      el.style.setProperty('--sp', Math.min(1, Math.max(0, (header - r.top) / r.height)).toFixed(3));
      mx += (tx - mx) * 0.08;
      my += (ty - my) * 0.08;
      el.style.setProperty('--mx', `${(mx * 100).toFixed(2)}%`);
      el.style.setProperty('--my', `${(my * 100).toFixed(2)}%`);
      if (seen && (Math.abs(tx - mx) > 0.001 || Math.abs(ty - my) > 0.001)) raf = requestAnimationFrame(frame);
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width;
      ty = (e.clientY - r.top) / r.height;
      request();
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      request();
    });
    io.observe(el);
    frame();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    if (fine && !still) el.addEventListener('pointermove', onMove);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      el.removeEventListener('pointermove', onMove);
      html.removeAttribute('data-header-dark');
    };
  }, [root]);
}
