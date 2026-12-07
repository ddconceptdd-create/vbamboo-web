'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import FogLeaves from './FogLeaves';

gsap.registerPlugin(ScrollTrigger);

/**
 * Opening transition, after bamboo in mist: the hero is held in place (sticky) while the
 * ivory page rises over it with the user's own scroll. The page's leading edge is a soft
 * fog (a gradient mask, no cut line); meanwhile
 *   name rises 40px and fades, slogan fades, the film drifts 40px, a mist layer thickens
 *   over the forest, and the cue fades.
 * Everything is scrubbed (linear, smoothing 1), so scrolling back reverses it. No pinning
 * of the page, no scroll lock. Reduced motion: the hero scrolls away normally and the fog
 * is a plain gradient. The film is told to pause once the page has covered it.
 */
export default function FogDissolveTransition({ hero, children }: { hero: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const stage = el.querySelector<HTMLElement>('.fog__stage');
      const q = (s: string) => el.querySelector<HTMLElement>(s);
      el.classList.add('is-live');
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => `+=${window.innerHeight}`,
          scrub: 1,
          invalidateOnRefresh: true,
          onLeave: () => {
            if (stage) stage.style.visibility = 'hidden';
            window.dispatchEvent(new CustomEvent('vb:hero-covered', { detail: true }));
          },
          onEnterBack: () => {
            if (stage) stage.style.visibility = '';
            window.dispatchEvent(new CustomEvent('vb:hero-covered', { detail: false }));
          },
        },
      });
      const title = q('[data-hero-title]');
      const slogan = q('[data-hero-slogan]');
      const media = q('[data-hero-media]');
      const cue = q('.fog__stage .p-hero__down');
      const mist = q('.fog__mist');
      const veil = q('.fog__veil');
      if (media) tl.fromTo(media, { y: 0 }, { y: -40, duration: 1 }, 0);
      if (title) tl.fromTo(title, { y: 0, opacity: 1 }, { y: -40, opacity: 0, duration: 0.4 }, 0);
      if (slogan) tl.fromTo(slogan, { opacity: 1 }, { opacity: 0, duration: 0.3 }, 0);
      if (cue) tl.fromTo(cue, { opacity: 1 }, { opacity: 0, duration: 0.15 }, 0);
      // the fog rises out of the page edge with the scroll (grows from the page edge, so the hero is clear at the start)
      if (veil) tl.fromTo(veil, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.55 }, 0);
      if (mist) tl.fromTo(mist, { opacity: 0 }, { opacity: 0.9, duration: 0.8 }, 0.1);
      tl.set({}, {}, 1);
      return () => {
        el.classList.remove('is-live');
        if (stage) stage.style.visibility = '';
        window.dispatchEvent(new CustomEvent('vb:hero-covered', { detail: false }));
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={root} className="fog">
      {/* Tells the header it is over the forest: its bottom follows the rising page. */}
      <div className="fog__probe" data-header-over aria-hidden="true" />
      <div className="fog__stage">
        {hero}
        <div className="fog__mist" aria-hidden="true" />
      </div>
      <div className="fog__panel">
        <div className="fog__veil" aria-hidden="true" />
        <FogLeaves />
        {children}
      </div>
    </div>
  );
}
