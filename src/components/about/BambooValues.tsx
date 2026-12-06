'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * VBAMBOO's core values grown along a bamboo culm: the stem draws itself with the scroll
 * (two thin edges, scrubbed) and each value sits at a node, alternating left and right.
 * Only the confirmed values are shown. Phones: stem on the left, values on the right.
 * Reduced motion: the stem is simply there.
 */
export default function BambooValues({ heading, items }: { heading: string; items: { title: string; text: string }[] }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const stem = el.querySelector<HTMLElement>('.ab-culm__stem');
      if (!stem) return;
      gsap.fromTo(stem, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 65%', end: 'bottom 70%', scrub: 1 } });
    });
    return () => mm.revert();
  }, []);
  return (
    <div ref={root} className="ab-culm" aria-labelledby="values-h">
      <h3 id="values-h" className="ab-values__title" data-reveal="rise">
        {heading}
      </h3>
      <span className="ab-culm__stem" aria-hidden="true" />
      <ol className="ab-culm__list">
        {items.map((it, i) => (
          <li key={i} className="ab-culm__item" data-reveal="rise">
            <span className="ab-culm__node" aria-hidden="true" />
            <span className="ab-culm__num" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <h4>{it.title}</h4>
            <p>{it.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
