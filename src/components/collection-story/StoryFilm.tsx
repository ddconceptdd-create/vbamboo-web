'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

type Props = {
  film: { src: string; mobile: string | null } | null;
  poster: string | null;
  alt: string;
  labels: { play: string; pause: string };
};

/**
 * The collection's film across the full width. It is fetched only when the
 * section comes near, plays muted while in view and stops when it leaves.
 * Reduced motion or data saver: the photograph stays until the visitor presses play.
 */
export default function StoryFilm({ film, poster, alt, labels }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const held = useRef(false);

  useEffect(() => {
    const el = box.current;
    const v = video.current;
    if (!el || !v || !film) return;
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    held.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!c?.saveData;
    let visible = false;
    const sync = () => {
      if (visible && !held.current && !document.hidden) {
        if (!v.getAttribute('src')) v.src = film.mobile && window.matchMedia('(max-width: 1024px)').matches ? film.mobile : film.src;
        v.play().catch(() => undefined);
      } else v.pause();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.intersectionRatio > 0.2;
        sync();
      },
      { threshold: [0, 0.2], rootMargin: '200px 0px' },
    );
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    const toggle = () => {
      held.current = !v.paused;
      if (held.current) v.pause();
      else {
        visible = true;
        sync();
      }
    };
    el.addEventListener('vb-toggle', toggle);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      el.removeEventListener('vb-toggle', toggle);
      v.pause();
      v.removeAttribute('src');
      v.load();
    };
  }, [film]);

  return (
    <div ref={box} className="cs-film__box">
      {poster && <Image src={poster} alt={alt} fill sizes="100vw" />}
      {film && (
        <video
          ref={video}
          className="cs-film__video"
          data-on={on || undefined}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => {
            setOn(true);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
        />
      )}
      {film && (
        <button
          type="button"
          className="cs-film__toggle"
          aria-label={playing ? labels.pause : labels.play}
          title={playing ? labels.pause : labels.play}
          onClick={() => box.current?.dispatchEvent(new Event('vb-toggle'))}
        >
          <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
            <path d={playing ? 'M3 1.5h2.2v11H3zM8.8 1.5H11v11H8.8z' : 'M3.5 1.5v11l9-5.5z'} fill="currentColor" />
          </svg>
        </button>
      )}
    </div>
  );
}
