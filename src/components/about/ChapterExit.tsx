'use client';

import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Editorial slide transition (the page-turn of the reference): as a chapter leaves, its
 * content lifts 28px and softens to 40% while the next chapter rises into place. Scrubbed
 * to the scroll (reversible), desktop only, never on the sticky Sketch to Reality stage or
 * the full-bleed space frame, and no scroll hijacking.
 */
export default function ChapterExit() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      document.querySelectorAll<HTMLElement>('.ab-ch').forEach((ch) => {
        if (ch.classList.contains('ab-ch--design') || ch.classList.contains('ab-ch--space')) return;
        const blocks = [...ch.children].filter((c) => !c.classList.contains('ab-letter') && !c.classList.contains('ab-ch__bg')) as HTMLElement[];
        if (!blocks.length) return;
        gsap.to(blocks, {
          opacity: 0.4,
          y: -28,
          ease: 'none',
          scrollTrigger: { trigger: ch, start: 'bottom 62%', end: 'bottom 8%', scrub: 1 },
        });
      });
    });
    return () => mm.revert();
  }, []);
  return null;
}
