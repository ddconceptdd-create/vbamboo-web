'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

type Props = {
  /** Landscape film (desktop, tablet). Without it only the poster shows. */
  src?: string | null;
  /** Portrait film for phones; falls back to `src`. */
  mobileSrc?: string | null;
  poster: string | null;
  /** Poster is the page's first picture: preload it. */
  eager?: boolean;
  /** Start when this close to the screen (px). */
  margin?: number;
  className?: string;
  /** Render a small pause/play button inside (hero). */
  control?: { play: string; pause: string } | false;
  /** Pause while another layer covers this one (the fog transition tells us). */
  coverEvent?: string;
  sizes?: string;
};

/**
 * Looping, muted film with the poster underneath from the first paint (never a black
 * frame). The film fades in once it can play, plays only while it is near the screen and
 * the tab is visible, and is replaced by the poster for reduced motion, data saving or
 * a failed load. Nothing is fetched until the element is close to the viewport.
 */
export default function LivingBambooVideo({ src, mobileSrc, poster, eager, margin = 200, className = '', control = false, coverEvent, sizes = '100vw' }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const state = useRef({ near: false, covered: false, hidden: false, user: false });

  // Choose the film once: portrait file on phones, and none for reduced motion / data saving.
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (reduce.matches || conn?.saveData) return;
    const phone = window.matchMedia('(max-width: 699px)').matches;
    const id = requestAnimationFrame(() => setUrl((phone ? mobileSrc || src : src || mobileSrc) ?? null));
    return () => cancelAnimationFrame(id);
  }, [src, mobileSrc]);

  useEffect(() => {
    const v = video.current;
    const el = box.current;
    if (!v || !el || !url) return;
    const st = state.current;
    const sync = () => {
      const want = st.near && !st.covered && !st.hidden && !st.user;
      if (want && v.paused) v.play().catch(() => undefined);
      else if (!want && !v.paused) v.pause();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        st.near = e.isIntersecting;
        sync();
      },
      { rootMargin: `${margin}px 0px` },
    );
    io.observe(el);
    const onVis = () => {
      st.hidden = document.hidden;
      sync();
    };
    const onCover = (e: Event) => {
      st.covered = Boolean((e as CustomEvent<boolean>).detail);
      sync();
    };
    const onToggle = () => {
      st.user = !st.user;
      setPaused(st.user);
      sync();
    };
    document.addEventListener('visibilitychange', onVis);
    if (coverEvent) window.addEventListener(coverEvent, onCover);
    el.addEventListener('vb:toggle', onToggle);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      if (coverEvent) window.removeEventListener(coverEvent, onCover);
      el.removeEventListener('vb:toggle', onToggle);
      v.pause(); // never keep playing after leaving the page
      v.removeAttribute('src');
      v.load();
    };
  }, [url, margin, coverEvent]);

  return (
    <div ref={box} className={`lbv ${ready ? 'is-ready' : ''} ${className}`}>
      {poster && <Image className="lbv__poster" src={poster} alt="" fill sizes={sizes} priority={eager} />}
      {url && (
        <video
          ref={video}
          className="lbv__film"
          src={url}
          poster={poster ?? undefined}
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
          disablePictureInPicture
          onPlaying={() => setReady(true)}
          onError={() => {
            setUrl(null);
            setReady(false);
          }}
        />
      )}
      {url && control && (
        <button
          type="button"
          className="lbv__ctl"
          aria-pressed={paused}
          aria-label={paused ? control.play : control.pause}
          onClick={() => box.current?.dispatchEvent(new Event('vb:toggle'))}
        >
          {paused ? (
            <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
              <path d="M4 2.5v11l9-5.5z" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
              <path d="M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}
