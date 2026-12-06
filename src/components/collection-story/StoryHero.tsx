'use client';

import Image from 'next/image';
import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';

type Props = {
  image: string | null;
  focus: string;
  alt: string;
  name: string;
  badge: string | null;
  card: { drawing: string | null; drawingDark: boolean; lines: string[]; more: string };
  scrollLabel: string;
};

/**
 * Opening of a collection page. On arrival the photograph opens out of a small
 * window in the middle of a ruled black sheet (the hairlines fade as it grows),
 * then the name and the drawing card arrive. Reduced motion: shown at rest.
 */
export default function StoryHero({ image, focus, alt, name, badge, card }: Props) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.dataset.ready = '';
      return;
    }
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.inOut' } });
    tl.set(q('.cs-hero__sheet'), { autoAlpha: 1 })
      .fromTo(q('.cs-hero__media'), { clipPath: 'inset(42% 44% 42% 44%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5 }, 0.35)
      .fromTo(q('.cs-hero__media img'), { scale: 1.35 }, { scale: 1, duration: 1.8, ease: 'expo.out' }, 0.35)
      .to(q('.cs-hero__sheet'), { autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, 1.1)
      .fromTo(q('.cs-hero__name > span'), { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out' }, 1.35)
      .fromTo(q('.cs-hero__card'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 1.55)
      .fromTo(q('.cs-hero__meta'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 1.7);
    tl.progress(0.0001).progress(0);
    el.dataset.ready = '';
    // Wait for the opening logo screen, when there is one.
    const html = document.documentElement;
    const mo = new MutationObserver(() => {
      if (html.hasAttribute('data-splash')) return;
      mo.disconnect();
      tl.play();
    });
    if (html.hasAttribute('data-splash')) mo.observe(html, { attributes: true, attributeFilter: ['data-splash'] });
    else tl.play();
    return () => {
      mo.disconnect();
      tl.revert();
    };
  }, []);

  return (
    <section ref={root} className="cs-hero" data-header-over aria-label={name}>
      <div className="cs-hero__media">
        {image && <Image src={image} alt={alt} fill sizes="100vw" preload style={{ objectPosition: focus }} />}
      </div>
      <div className="cs-hero__shade" aria-hidden="true" />
      <div className="cs-hero__sheet" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <h1 className="cs-hero__name">
        <span>{name}</span>
      </h1>
      {badge && <span className="badge-sample cs-hero__badge">{badge}</span>}
      <aside className="cs-hero__card">
        {card.drawing && (
          <span className="cs-hero__plan" data-dark={card.drawingDark || undefined}>
            <Image src={card.drawing} alt="" fill sizes="200px" />
          </span>
        )}
        <p className="cs-hero__card-name">{name}</p>
        {card.lines.map((l) => (
          <p key={l} className="cs-hero__card-line">
            {l}
          </p>
        ))}
        <a href="#concept" className="cs-link cs-hero__more">
          {card.more}
        </a>
      </aside>
      <p className="cs-hero__meta" aria-hidden="true">
        VBamboo · {new Date().getFullYear()}
      </p>
    </section>
  );
}
