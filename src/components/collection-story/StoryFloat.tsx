'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

type Props = { title: [string, string]; cta: { label: string; href: string }; images: string[] };

/* Where each picture floats (% of the section) and how fast it drifts against the scroll. */
const SPOTS = [
  { x: 12, y: 18, w: 11, s: 0.35 },
  { x: 70, y: 10, w: 7, s: 0.6 },
  { x: 8, y: 58, w: 8, s: 0.5 },
  { x: 80, y: 52, w: 12, s: 0.3 },
  { x: 30, y: 74, w: 6, s: 0.7 },
  { x: 58, y: 78, w: 9, s: 0.45 },
  { x: 40, y: 6, w: 5, s: 0.8 },
  { x: 90, y: 84, w: 5, s: 0.65 },
];

/** A dark room with the other collections' pictures drifting at different depths around one line. */
export default function StoryFloat({ title, cta, images }: Props) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const items = [...el.querySelectorAll<HTMLElement>('[data-depth]')];
    let frame = 0;
    let live = false;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight; // 0 when centred
      for (const it of items) it.style.transform = `translate3d(0, ${(p * Number(it.dataset.depth) * 260).toFixed(1)}px, 0)`;
    };
    const request = () => {
      if (live && !frame) frame = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(([e]) => {
      live = e.isIntersecting;
      request();
    });
    io.observe(el);
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={root} className="cs-float" aria-labelledby="cs-float-title">
      {images.map((src, i) => {
        const s = SPOTS[i % SPOTS.length];
        return (
          <span key={src + i} className="cs-float__item" data-depth={s.s} style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}vw` }} aria-hidden="true">
            <span className="cs-float__img" data-reveal="cs-mask" style={{ '--d': `${i * 90}ms` } as React.CSSProperties}>
              <Image src={src} alt="" fill sizes="12vw" />
            </span>
          </span>
        );
      })}
      <div className="cs-float__text">
        <h2 id="cs-float-title" className="cs-display" data-reveal="">
          {title[0]} <em>{title[1]}</em>
        </h2>
        <Link href={cta.href} className="cs-link" data-reveal="" style={{ '--d': '150ms' } as React.CSSProperties}>
          {cta.label}
        </Link>
      </div>
    </section>
  );
}
