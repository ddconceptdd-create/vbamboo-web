'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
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
  /** Background film that takes over from the photo once it can play (muted, looped). */
  film?: { src: string; mobile: string | null } | null;
  filmLabels?: { play: string; pause: string };
};

/** How long the photo holds the screen before the film fades in over it. */
const PHOTO_HOLD_MS = 1600;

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

  // Film: loads after the photo, fades in when it can play; never starts by itself with
  // "reduce motion" or Save-Data; pauses while scrolled away; the visitor can pause it.
  const film = useRef<HTMLVideoElement>(null);
  const [filmOn, setFilmOn] = useState(false);
  const [paused, setPaused] = useState(true);
  const userPaused = useRef(false);
  const src = p.film?.src;
  useEffect(() => {
    const v = film.current;
    const el = root.current;
    if (!src || !v || !el) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!conn?.saveData;
    userPaused.current = calm;
    let onScreen = true;
    const sync = () => {
      if (onScreen && !userPaused.current) v.play().catch(() => setPaused(true));
      else v.pause();
    };
    const t = window.setTimeout(() => {
      if (calm) return;
      v.preload = 'auto';
      v.load();
      sync();
    }, PHOTO_HOLD_MS);
    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.intersectionRatio >= 0.15;
        if (v.preload === 'auto') sync();
      },
      { threshold: [0, 0.15] },
    );
    io.observe(el);
    const playing = () => {
      setFilmOn(true);
      setPaused(false);
    };
    const pause = () => setPaused(true);
    v.addEventListener('playing', playing);
    v.addEventListener('pause', pause);
    return () => {
      window.clearTimeout(t);
      io.disconnect();
      v.removeEventListener('playing', playing);
      v.removeEventListener('pause', pause);
    };
  }, [src]);
  const toggleFilm = () => {
    const v = film.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      if (v.preload !== 'auto') {
        v.preload = 'auto';
        v.load();
      }
      v.play().catch(() => setPaused(true));
    } else {
      userPaused.current = true;
      v.pause();
    }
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
        {p.film && (
          <video ref={film} className="p-hero__film" data-on={filmOn || undefined} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1}>
            {p.film.mobile && <source src={p.film.mobile} media="(max-width: 1024px)" type="video/mp4" />}
            <source src={p.film.src} type={p.film.src.endsWith('.webm') ? 'video/webm' : 'video/mp4'} />
          </video>
        )}
      </div>
      <div className="p-hero__shade" aria-hidden="true" />
      {/* Gold lines that step out to the edges as the photograph settles (rules.css). */}
      <div className="p-hero__open" aria-hidden="true">
        <i className="ln-t" />
        <i className="ln-b" />
        <i className="ln-l" />
        <i className="ln-r" />
        <i className="nd nd-tl" />
        <i className="nd nd-tr" />
        <i className="nd nd-bl" />
        <i className="nd nd-br" />
      </div>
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
      {p.film && p.filmLabels && (
        <div className="hero-controls p-hero__controls">
          <button type="button" onClick={toggleFilm} aria-label={paused ? p.filmLabels.play : p.filmLabels.pause} title={paused ? p.filmLabels.play : p.filmLabels.pause}>
            {paused ? (
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M3.5 1.5v11l9-5.5z" fill="currentColor" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M3 1.5h2.6v11H3zM8.4 1.5H11v11H8.4z" fill="currentColor" />
              </svg>
            )}
          </button>
        </div>
      )}
      <button type="button" className="p-hero__down" onClick={down} aria-label={p.scrollLabel}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
          <path d="M12 3v17M5.5 13.5 12 20l6.5-6.5" />
        </svg>
      </button>
    </section>
  );
}
