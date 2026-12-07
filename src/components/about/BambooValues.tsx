'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * VBAMBOO's core values laid along a bamboo culm turned on its side: the stem draws itself
 * left to right with the scroll (two thin edges, scrubbed), and each value hangs from a node.
 * Desktop: all values in one row. Tablet and phones: the row scrolls sideways, snapping to
 * each value. Reduced motion: the stem is simply there.
 */
export default function BambooValues({ heading, items }: { heading: string; items: { title: string; text: string }[] }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tubes = gsap.utils.toArray<HTMLElement>('.ab-culm__tube', el);
      if (!tubes.length) return;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 70%', scrub: 1 },
      });
      tl.fromTo(tubes, { scaleX: 0 }, { scaleX: 1, duration: 1, stagger: 1 });
    });
    return () => mm.revert();
  }, []);
  return (
    <div ref={root} className="ab-culm" aria-labelledby="values-h">
      <h3 id="values-h" className="ab-values__title" data-reveal="rise">
        {heading}
      </h3>
      <ol className="ab-culm__list">
        {items.map((it, i) => (
          <li key={i} className="ab-culm__item" data-reveal="rise" style={{ '--d': `${i * 90}ms` } as CSSProperties}>
            <span className="ab-culm__rail" aria-hidden="true">
              <span className="ab-culm__tube" />
              <span className="ab-culm__node" />
            </span>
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
