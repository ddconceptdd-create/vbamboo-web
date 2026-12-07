'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

type Props = { title: [string, string]; cta: { label: string; href: string }; images: string[] };

/*
 * Three depths around the title. Far pictures are small, dim and soft and barely
 * move; near ones are large, clear and move most, with the scroll and the cursor.
 * x, y: % of the room; w: width in vw.
 */
type Spot = { x: number; y: number; w: number; depth: 'far' | 'mid' | 'near' };
const SPOTS: Spot[] = [
  { x: 3, y: 6, w: 15, depth: 'near' },
  { x: 77, y: 4, w: 16, depth: 'near' },
  { x: 2, y: 56, w: 13, depth: 'near' },
  { x: 79, y: 54, w: 17, depth: 'near' },
  { x: 24, y: 9, w: 10, depth: 'mid' },
  { x: 60, y: 12, w: 9, depth: 'mid' },
  { x: 18, y: 66, w: 10, depth: 'mid' },
  { x: 63, y: 68, w: 11, depth: 'mid' },
  { x: 41, y: 74, w: 8, depth: 'mid' },
  { x: 43, y: 3, w: 6, depth: 'far' },
  { x: 16, y: 38, w: 6, depth: 'far' },
  { x: 72, y: 36, w: 6, depth: 'far' },
  { x: 35, y: 58, w: 5, depth: 'far' },
  { x: 56, y: 82, w: 5, depth: 'far' },
];
const SPEED = { far: 0.18, mid: 0.45, near: 0.85 };

/** The other collections, around one line, in a dark room with depth. */
export default function StoryFloat({ title, cta, images }: Props) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const items = [...el.querySelectorAll<HTMLElement>('[data-depth]')];
    const fine = window.matchMedia('(pointer: fine)').matches;
    let frame = 0;
    let live = false;
    let mx = 0;
    let my = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight; // 0 when centred
      for (const it of items) {
        const s = SPEED[it.dataset.depth as Spot['depth']];
        it.style.transform = `translate3d(${(mx * s * 28).toFixed(1)}px, ${(p * s * 220 + my * s * 18).toFixed(1)}px, 0)`;
      }
    };
    const request = () => {
      if (live && !frame) frame = requestAnimationFrame(update);
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5;
      my = (e.clientY - r.top) / r.height - 0.5;
      request();
    };
    const io = new IntersectionObserver(([e]) => {
      live = e.isIntersecting;
      request();
    });
    io.observe(el);
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    if (fine) el.addEventListener('pointermove', onMove);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      el.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={root} className="cs-float" aria-labelledby="cs-float-title">
      {SPOTS.slice(0, images.length).map((s, i) => (
        <span
          key={i}
          className="cs-float__item"
          data-depth={s.depth}
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}vw` }}
          aria-hidden="true"
        >
          <span className="cs-float__img" data-reveal="cs-mask" style={{ '--d': `${(i % 5) * 90}ms` } as React.CSSProperties}>
            <Image src={images[i]} alt="" fill sizes={`${s.w + 2}vw`} />
          </span>
        </span>
      ))}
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
