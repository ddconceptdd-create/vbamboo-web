'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

// x: where it starts across the width (%), s: size, d: seconds to fall, delay: seconds (negative = already falling), r: spin direction
const LEAVES = [
  { x: 4, s: 1.5, d: 13, delay: -1, r: 1 },
  { x: 11, s: 0.9, d: 17, delay: -9, r: -1 },
  { x: 18, s: 1.2, d: 15, delay: -5, r: 1 },
  { x: 26, s: 0.8, d: 19, delay: -13, r: -1 },
  { x: 34, s: 1.6, d: 14, delay: -7, r: 1 },
  { x: 42, s: 1, d: 18, delay: -2, r: -1 },
  { x: 50, s: 1.3, d: 16, delay: -11, r: 1 },
  { x: 57, s: 0.85, d: 20, delay: -4, r: -1 },
  { x: 64, s: 1.5, d: 13.5, delay: -8, r: 1 },
  { x: 71, s: 1, d: 17, delay: -15, r: -1 },
  { x: 78, s: 1.25, d: 15, delay: -3, r: 1 },
  { x: 85, s: 0.9, d: 19, delay: -10, r: -1 },
  { x: 91, s: 1.45, d: 14, delay: -6, r: 1 },
  { x: 96, s: 0.8, d: 18, delay: -12, r: -1 },
];

/**
 * Bamboo leaves falling through the fog where the forest meets the page. The layer rides on the
 * page's rising edge, so the leaves drift down through the mist as it passes. It only animates
 * while it is on screen, and is not drawn for visitors who ask for reduced motion.
 */
export default function FogLeaves() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    if (!layer) return;
    const io = new IntersectionObserver(([e]) => layer.toggleAttribute('data-on', e.isIntersecting));
    io.observe(layer);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="fogleaves" aria-hidden="true">
      {LEAVES.map((l, i) => (
        <span key={i} className="fogleaves__leaf" style={{ '--x': `${l.x}%`, '--s': l.s, '--d': `${l.d}s`, '--delay': `${l.delay}s`, '--r': l.r } as CSSProperties}>
          <svg viewBox="0 0 60 16" width="60" height="16">
            <path d="M0 8 C15 1 42 2 60 9 C41 13 15 14 0 8Z" />
            <path d="M2 8 L56 9" />
          </svg>
        </span>
      ))}
    </div>
  );
}
