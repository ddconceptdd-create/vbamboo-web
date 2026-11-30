'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { scrollToTarget, useHeroMotion } from './useHeroMotion';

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

  useHeroMotion(root);
  const down = () => scrollToTarget(p.target);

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
