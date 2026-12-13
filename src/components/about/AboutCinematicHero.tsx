'use client';

import { scrollToTarget } from '@/components/useHeroMotion';
import LivingBambooVideo from './LivingBambooVideo';

/**
 * About opening: the living bamboo forest fills the screen under the transparent bar.
 * VBAMBOO small and centred, the slogan low on the screen, the arrow at the bottom edge.
 * Entrance (CSS): poster at once, film fades in 1200ms, name 1000ms, slogan 800ms, 300ms later.
 * Scroll motion belongs to FogDissolveTransition, which holds this section in place.
 */
export default function AboutCinematicHero({
  poster,
  film,
  filmMobile,
  name,
  slogan,
  target,
  scrollLabel,
  playLabel,
  pauseLabel,
}: {
  poster: string | null;
  film: string | null;
  filmMobile: string | null;
  name: string;
  slogan: string;
  target: string;
  scrollLabel: string;
  playLabel: string;
  pauseLabel: string;
}) {
  return (
    <section className="p-hero ab-hero" aria-labelledby="ab-hero-name" data-header-over="">
      <div className="ab-hero__media" data-hero-media>
        <LivingBambooVideo src={film} mobileSrc={filmMobile} poster={poster} eager coverEvent="vb:hero-covered" control={{ play: playLabel, pause: pauseLabel }} />
      </div>
      <div className="ab-hero__shade" aria-hidden="true" />
      <h1 id="ab-hero-name" className="ab-hero__name" data-hero-title>
        {name}
      </h1>
      <p className="ab-hero__slogan" data-hero-slogan>
        {slogan}
      </p>
      <button type="button" className="p-hero__down" onClick={() => scrollToTarget(target)} aria-label={scrollLabel}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
          <path d="M12 3v17M5.5 13.5 12 20l6.5-6.5" />
        </svg>
      </button>
    </section>
  );
}
