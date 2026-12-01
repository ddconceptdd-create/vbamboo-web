'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

import { BACK, FRONT, GROUND, LOOSE, MASS, VB_H, VB_W, type Leaf } from './leafEdge';

const g = (leaves: Leaf[]) => leaves.map((l, i) => <path key={i} d={l.d} transform={`translate(${l.x} ${l.y}) rotate(${l.a})`} />);

/**
 * Opening transition: the hero stays in place (sticky) while the ivory page rises over it
 * with the natural scroll; its leading edge is the leaf band above, which grows with the
 * scroll progress and shrinks back when scrolling up (scrub 1.2, ease none, ~100vh).
 * Meanwhile the photo rises 48px, the hero title rises 80px and fades, and the scroll cue fades.
 * No pinning of the page, no scroll lock: everything is tied to the user's own scroll.
 * Reduced motion: the hero scrolls away normally and the edge is not drawn.
 */
export default function OrganicHeroTransition({ hero, children }: { hero: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const stage = el.querySelector<HTMLElement>('.oht__stage');
      const title = el.querySelector<HTMLElement>('.oht__stage h1');
      const cue = el.querySelector<HTMLElement>('.oht__stage .p-hero__down');
      const photo = el.querySelector<HTMLElement>('.oht__stage .p-hero__media');
      const q = (s: string) => el.querySelectorAll<SVGGElement>(s);
      el.classList.add('is-live');
      // The page below is see-through, so cut the held hero off exactly at the rising edge
      // (tied to the raw scroll, not the smoothed timeline, so no gap ever opens).
      let frame = 0;
      const clip = () => {
        frame = 0;
        if (!stage) return;
        const covered = Math.min(Math.max(-el.getBoundingClientRect().top, 0), stage.offsetHeight);
        stage.style.clipPath = covered > 0 ? `inset(0 0 ${covered}px 0)` : '';
      };
      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(clip);
      };
      clip();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => `+=${window.innerHeight}`,
          scrub: 1.2,
          invalidateOnRefresh: true,
          // once the page has covered the forest, stop painting it
          onLeave: () => stage && (stage.style.visibility = 'hidden'),
          onEnterBack: () => stage && (stage.style.visibility = ''),
        },
      });
      // the photo rises slightly (the hero keeps 64px of spare picture below)
      if (photo) tl.fromTo(photo, { y: 0 }, { y: -48, duration: 1 }, 0);
      if (title) tl.fromTo(title, { y: 0, opacity: 1 }, { y: -80, opacity: 0, duration: 0.45 }, 0);
      if (cue) tl.fromTo(cue, { opacity: 1 }, { opacity: 0, duration: 0.15 }, 0);
      tl.fromTo(q('.oht__back'), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.5 }, 0)
        .fromTo(q('.oht__front'), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.55 }, 0.04)
        .fromTo(q('.oht__loose'), { y: 70, opacity: 0 }, { y: -10, opacity: 1, duration: 0.5 }, 0.1)
        .set({}, {}, 1);
      return () => {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        cancelAnimationFrame(frame);
        el.classList.remove('is-live');
        if (stage) {
          stage.style.visibility = '';
          stage.style.clipPath = '';
        }
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={root} className="oht">
      {/* Tells the header it is over the photo: its bottom follows the rising page. */}
      <div className="oht__probe" data-header-over aria-hidden="true" />
      <div className="oht__stage">{hero}</div>
      <div className="oht__panel">
        <svg className="oht__edge" viewBox={`0 0 ${VB_W} ${VB_H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
          <g className="oht__back">{g(BACK)}</g>
          <g className="oht__loose">{g(LOOSE)}</g>
          <g className="oht__front">
            <path d={MASS.d} />
            {g(FRONT)}
            {g(GROUND)}
          </g>
        </svg>
        {children}
      </div>
    </div>
  );
}
