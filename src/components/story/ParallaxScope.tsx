'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Layered parallax for everything marked [data-depth="<px>"] inside: each layer travels
 * its depth in total (half below, half above its place) while it crosses the screen,
 * scrubbed to the scroll. Full on desktop, ~55% on tablet, off on phones and with
 * reduced motion. Only transform changes, so layout and reading order never move.
 */
export default function ParallaxScope({ children, className = '' }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    const run = (factor: number) => {
      el.querySelectorAll<HTMLElement>('[data-depth]').forEach((layer) => {
        const d = (Number(layer.dataset.depth) || 0) * factor;
        if (!d) return;
        gsap.fromTo(
          layer,
          { y: d / 2 },
          { y: -d / 2, ease: 'none', scrollTrigger: { trigger: layer, start: 'top bottom', end: 'bottom top', scrub: 1.2 } },
        );
      });
    };
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => run(1));
    mm.add('(min-width: 700px) and (max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => run(0.55));
    return () => mm.revert();
  }, []);
  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
