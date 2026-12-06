'use client';

import { useEffect, useRef } from 'react';

// Where each leaf starts across the width (%), how long it takes to fall (s), when it starts, how big it is.
const LEAVES = [
  { x: 6, d: 19, delay: -2, s: 1 },
  { x: 14, d: 24, delay: -11, s: 0.75 },
  { x: 22, d: 21, delay: -6, s: 0.9 },
  { x: 58, d: 26, delay: -15, s: 0.7 },
  { x: 81, d: 22, delay: -4, s: 0.85 },
  { x: 92, d: 28, delay: -18, s: 0.65 },
];

/**
 * A few bamboo leaves drifting down behind a dark section, very slowly and faintly. They stay on
 * screen while the section scrolls by (sticky layer), or with `fill` cover just their section;
 * `area` keeps them to a band of the width (%). They stop when the section is out of view and are
 * not drawn at all for visitors who ask for reduced motion.
 */
export default function FallingLeaves({ area = [0, 100], fill = false }: { area?: [number, number]; fill?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el || !ref.current) return;
    const layer = ref.current;
    const io = new IntersectionObserver(([e]) => layer.toggleAttribute('data-on', e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`leaves${fill ? ' leaves--fill' : ''}`} aria-hidden="true">
      {LEAVES.map((l, i) => (
        <span key={i} className="leaves__leaf" style={{ '--x': `${area[0] + (l.x / 100) * (area[1] - area[0])}%`, '--d': `${l.d}s`, '--delay': `${l.delay}s`, '--s': l.s } as React.CSSProperties}>
          <svg viewBox="0 0 60 16" width="60" height="16">
            <path d="M0 8 C15 1 42 2 60 9 C41 13 15 14 0 8Z" />
            <path d="M2 8 L56 9" />
          </svg>
        </span>
      ))}
    </div>
  );
}
