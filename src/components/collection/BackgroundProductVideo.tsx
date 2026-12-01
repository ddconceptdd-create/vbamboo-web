'use client';

import { useEffect, useRef, useState } from 'react';
import type { ExperienceFilm, VideoPlaybackState } from './types';

type Props = {
  film: ExperienceFilm;
  /** The detail view is open (or opening). False while the film is only being fetched ahead, or fading out. */
  active: boolean;
  /** The visitor has stopped the film, or the device asked for a still picture. */
  paused: boolean;
  /** Do not fetch anything until the visitor presses play. */
  still: boolean;
  onState: (s: VideoPlaybackState) => void;
};

/**
 * The collection's film behind the gallery. The photograph stays until the film
 * really plays, then the film fades in over it; it stops when the view closes,
 * the tab is hidden or the section is scrolled away, and is released on unmount.
 */
export default function BackgroundProductVideo({ film, active, paused, still, onState }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const want = active && !paused;

  // Choose the file for this screen, fetch ahead (hover on "See detail"), and let the data go afterwards.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.src = film.mobile && window.matchMedia('(max-width: 1024px)').matches ? film.mobile : film.src;
    if (!still) {
      v.preload = 'auto';
      v.load();
    }
    return () => {
      v.pause();
      v.removeAttribute('src');
      v.load();
    };
  }, [film.src, film.mobile, still]);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    let onScreen = true;
    let leaving = 0;
    const sync = () => {
      if (want && onScreen && !document.hidden) {
        if (v.readyState < 2) onState('loading');
        v.play().catch((e: DOMException) => {
          if (e.name === 'NotAllowedError') onState('paused');
        });
      } else v.pause();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.intersectionRatio >= 0.15;
        if (active) sync();
      },
      { threshold: [0, 0.15] },
    );
    io.observe(v);
    if (active) sync();
    else leaving = window.setTimeout(() => v.pause(), 800); // keeps running while it fades out
    document.addEventListener('visibilitychange', sync);
    return () => {
      io.disconnect();
      window.clearTimeout(leaving);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [want, active, onState]);

  return (
    <video
      ref={ref}
      className="cine-video"
      data-on={(active && (on || (still && !!film.poster))) || undefined}
      style={{ objectPosition: film.focus }}
      poster={film.poster ?? undefined}
      muted
      loop
      playsInline
      disablePictureInPicture
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => {
        setOn(true);
        onState('playing');
      }}
      onPause={() => onState('paused')}
      onError={(e) => {
        if (e.currentTarget.getAttribute('src')) onState('error');
      }}
    />
  );
}
