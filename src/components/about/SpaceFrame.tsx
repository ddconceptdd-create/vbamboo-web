'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Full-bleed architectural frame: as it enters, the frame settles from 0.94 to 1 and the
 * picture inside drifts 30px (scrubbed, no strong zoom). Static on phones and with reduced motion.
 */
export default function SpaceFrame({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 700px) and (prefers-reduced-motion: no-preference)', () => {
      const inner = el.querySelector<HTMLElement>('.ab-space__media');
      gsap.fromTo(el, { scale: 0.94 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 15%', scrub: 1 } });
      if (inner) gsap.fromTo(inner, { y: 15 }, { y: -15, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1 } });
    });
    return () => mm.revert();
  }, []);
  return (
    <div ref={root} className="ab-space__frame">
      {children}
    </div>
  );
}
