'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

type Props = {
  image: string;
  mobile: string | null;
  alt: string;
  focus: string;
  focusMobile: string;
  /** Studio cut-out instead of a room photo: shown whole on deep green. */
  cutout: boolean;
  collection: { name: string; href: string } | null;
  name: string;
  designer: string;
  target: string;
  scrollLabel: string;
  /** A small label on the photo, e.g. "Placeholder image". */
  tag?: string;
};

/**
 * Full-screen opening of a product page: the photograph under a light shade,
 * a centred three-line title (collection, piece, designer) and a scroll cue.
 * Entrance is CSS (it replays when the product changes, because the page remounts);
 * this component only adds the slow parallax and the title fading out as it leaves.
 */
export default function ProductHero(p: Props) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ok = window.matchMedia('(min-width: 960px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    const update = () => {
      frame = 0;
      const h = el.offsetHeight || 1;
      const y = Math.min(Math.max(window.scrollY, 0), h);
      // Image drifts at a quarter of the scroll, never more than 64px (the layer has 80px to spare).
      el.style.setProperty('--py', ok.matches ? `${Math.min(y * 0.25, 64).toFixed(1)}px` : '0px');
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
  }, []);

  const down = () => {
    const to = document.getElementById(p.target);
    if (!to) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Land the introduction right under the (now ivory) bar.
    const bar = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0;
    window.scrollTo({ top: to.getBoundingClientRect().top + window.scrollY - bar, behavior: reduce ? 'auto' : 'smooth' });
    to.focus({ preventScroll: true });
  };

  const style = { '--pfocus': p.focus, '--pfocus-m': p.focusMobile } as React.CSSProperties;

  return (
    <section ref={root} className="p-hero" data-header-over="top" data-cutout={p.cutout || undefined} style={style}>
      <div className="p-hero__media">
        <div className="p-hero__img">
          {p.mobile ? (
            <picture>
              <source media="(max-width: 699px)" srcSet={p.mobile} />
              <img src={p.image} alt={p.alt} fetchPriority="high" decoding="async" />
            </picture>
          ) : (
            <Image src={p.image} alt={p.alt} fill sizes="100vw" preload />
          )}
        </div>
      </div>
      <div className="p-hero__shade" aria-hidden="true" />
      {p.tag && <span className="ph-tag p-hero__tag">{p.tag}</span>}
      <div className="p-hero__title">
        {p.collection && (
          <Link href={p.collection.href} className="p-hero__l1">
            {p.collection.name}
          </Link>
        )}
        <h1 className="p-hero__l2">{p.name}</h1>
        {p.designer && <p className="p-hero__l3">{p.designer}</p>}
      </div>
      <button type="button" className="p-hero__down" onClick={down} aria-label={p.scrollLabel}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
          <path d="M12 3v17M5.5 13.5 12 20l6.5-6.5" />
        </svg>
      </button>
    </section>
  );
}
