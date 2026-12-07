'use client';

import { useEffect, useRef, useState } from 'react';

export type ChapterStop = { id: string; label: string };

/**
 * Seven small dots on the right edge (desktop) or a thin progress line (phones). The active
 * dot follows the scroll position; a click scrolls to that chapter. It appears once the
 * opening has been left and turns light over dark chapters.
 */
export default function ChapterProgressIndicator({ stops, label }: { stops: ChapterStop[]; label: string }) {
  const [active, setActive] = useState(-1);
  const [dark, setDark] = useState(false);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      let a = -1;
      let tone = false;
      stops.forEach((s, i) => {
        const el = document.getElementById(s.id);
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.top <= vh * 0.5) {
          a = i;
          tone = el.dataset.tone === 'dark' && r.bottom > vh * 0.5;
        }
      });
      const last = document.getElementById(stops[stops.length - 1]?.id);
      if (last && last.getBoundingClientRect().bottom < vh * 0.5) a = -1;
      setActive(a);
      setDark(tone);
      const doc = document.documentElement;
      const p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, doc.scrollHeight - vh)));
      bar.current?.style.setProperty('--p', p.toFixed(4));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      cancelAnimationFrame(frame);
    };
  }, [stops]);

  const go = (id: string) => {
    const to = document.getElementById(id);
    if (!to) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: to.getBoundingClientRect().top + window.scrollY - 8, behavior: reduce ? 'auto' : 'smooth' });
    to.focus({ preventScroll: true });
  };

  return (
    <nav className={`ab-cpi${active >= 0 ? ' is-on' : ''}${dark ? ' is-dark' : ''}`} aria-label={label}>
      <ol>
        {stops.map((s, i) => (
          <li key={s.id}>
            <button type="button" onClick={() => go(s.id)} aria-label={`${String(i + 1).padStart(2, '0')} ${s.label}`} aria-current={i === active ? 'true' : undefined} className={i === active ? 'is-active' : ''}>
              <span className="ab-cpi__tip" aria-hidden="true">
                {String(i + 1).padStart(2, '0')} · {s.label}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <span ref={bar} className="ab-cpi__bar" aria-hidden="true" />
    </nav>
  );
}
