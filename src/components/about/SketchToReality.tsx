'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

type Pic = { src: string | null; alt: string; ratio: string };

/**
 * Sketch to Reality, VBAMBOO's signature. One piece, two assets: the design drawing and the
 * finished photograph, scrubbed to the scroll inside a sticky stage that exists only in this
 * section (no scroll hijack; the user can scroll straight through).
 *   1  the drawing is drawn in (a soft wipe over the whole line drawing)   0 → .32
 *   2  the drawing rests, complete                                         .32 → .46
 *   3  the photograph opens beside it through a mask                       .46 → .78
 *   4  the drawing recedes to 28%, the photograph is the subject           .78 → 1
 * Drawing and photograph show different views, so they are never morphed or stretched:
 * two editorial panels on one stage. Phones and reduced motion: both panels stacked, each
 * revealed by the shared mask reveal (no pinning).
 */
export default function SketchToReality({
  sketch,
  photo,
  steps,
}: {
  sketch: Pic;
  photo: Pic;
  /** Three short captions: drawing, complete, built. */
  steps: [string, string, string];
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const q = (s: string) => el.querySelector<HTMLElement>(s)!;
      const draw = q('.s2r__draw');
      const sk = q('.s2r__sketch');
      const ph = q('.s2r__photo');
      const phImg = q('.s2r__photo img');
      const caps = el.querySelectorAll<HTMLElement>('.s2r__step');
      el.classList.add('is-live');
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true },
      });
      tl.fromTo(draw, { '--wipe': -12 }, { '--wipe': 112, duration: 0.32 }, 0)
        .fromTo(ph, { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 0.32 }, 0.46)
        .fromTo(phImg, { scale: 1.1 }, { scale: 1, duration: 0.5 }, 0.46)
        .fromTo(sk, { opacity: 1 }, { opacity: 0.28, duration: 0.22 }, 0.78)
        .fromTo(caps[0], { opacity: 1 }, { opacity: 0, duration: 0.06 }, 0.3)
        .fromTo(caps[1], { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.34)
        .fromTo(caps[1], { opacity: 1 }, { opacity: 0, duration: 0.06 }, 0.72)
        .fromTo(caps[2], { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.8)
        .set({}, {}, 1);
      return () => {
        el.classList.remove('is-live');
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={root} className="s2r">
      <div className="s2r__stage">
        <div className="s2r__panels container">
          <figure className="s2r__sketch" style={{ aspectRatio: sketch.ratio }} data-reveal="mask">
            <div className="s2r__draw">{sketch.src && <Image src={sketch.src} alt={sketch.alt} fill sizes="(min-width: 900px) 40vw, 100vw" />}</div>
          </figure>
          <figure className="s2r__photo" style={{ aspectRatio: photo.ratio }} data-reveal="mask">
            {photo.src && <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 900px) 52vw, 100vw" />}
          </figure>
        </div>
        <ol className="s2r__steps" aria-hidden="true">
          {steps.map((s, i) => (
            <li key={i} className="s2r__step">
              <span>{String(i + 1).padStart(2, '0')}</span> {s}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
