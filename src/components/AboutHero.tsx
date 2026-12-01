'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { scrollToTarget, useHeroMotion } from './useHeroMotion';

/**
 * Opening of the About page: the bamboo forest fills the screen under the
 * transparent bar, the slogan sits centred on two light, widely spaced lines.
 * Same motion as the product opening (CSS entrance, slow drift, title fade).
 */
export default function AboutHero({
  image,
  lines,
  target,
  scrollLabel,
  headerOver = true,
}: {
  image: string | null;
  lines: string[];
  target: string;
  scrollLabel: string;
  /** false when a wrapper (OrganicHeroTransition) tells the header where the photo ends */
  headerOver?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  // Inside OrganicHeroTransition the hero is held in place and the wrapper moves the photo.
  useHeroMotion(root, headerOver ? 56 : 0);

  return (
    <section ref={root} className="p-hero p-hero--about" data-header-over={headerOver ? '' : undefined}>
      <div className="p-hero__media">
        <div className="p-hero__img">{image && <Image src={image} alt="" fill sizes="100vw" preload />}</div>
      </div>
      <div className="p-hero__shade" aria-hidden="true" />
      <h1 className="p-hero__title a-hero__title">
        {lines.map((l, i) => (
          <span key={i} className="a-hero__line">
            {i > 0 && <span className="visually-hidden">– </span>}
            {l}
          </span>
        ))}
      </h1>
      <button type="button" className="p-hero__down" onClick={() => scrollToTarget(target)} aria-label={scrollLabel}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
          <path d="M12 3v17M5.5 13.5 12 20l6.5-6.5" />
        </svg>
      </button>
    </section>
  );
}
