'use client';

import { useEffect, type RefObject } from 'react';

/**
 * Shared motion of the full-screen openings (product, project, about): the photo
 * drifts slowly with the scroll (desktop only, capped so the spare edge never shows)
 * and the title fades as it leaves. Returns the scroll-to-content handler for the arrow.
 */
export function useHeroMotion(root: RefObject<HTMLElement | null>, maxDrift = 64) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ok = window.matchMedia('(min-width: 960px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    const update = () => {
      frame = 0;
      const h = el.offsetHeight || 1;
      const y = Math.min(Math.max(window.scrollY, 0), h);
      el.style.setProperty('--py', ok.matches ? `${Math.min(y * 0.25, maxDrift).toFixed(1)}px` : '0px');
      el.style.setProperty('--fade', Math.max(0, 1 - y / (h * 0.45)).toFixed(3));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    ok.addEventListener('change', request);
    return () => {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      ok.removeEventListener('change', request);
      cancelAnimationFrame(frame);
    };
  }, [root, maxDrift]);
}

/** Scroll to the section under the opening, landing right below the bar. */
export function scrollToTarget(id: string) {
  const to = document.getElementById(id);
  if (!to) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bar = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0;
  window.scrollTo({ top: to.getBoundingClientRect().top + window.scrollY - bar, behavior: reduce ? 'auto' : 'smooth' });
  to.focus({ preventScroll: true });
}
