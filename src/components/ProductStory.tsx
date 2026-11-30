'use client';

import { createElement, useEffect, useRef, useState, type ReactNode } from 'react';

export type StoryVisual =
  | { kind: 'video'; src: string; poster: string | null }
  | { kind: 'model'; src: string; poster: string | null; alt: string }
  | { kind: 'photos'; images: { src: string; alt: string }[]; contain: boolean };

export type StoryStep = { eyebrow: string; title: string; text?: string };

type Props = {
  steps: StoryStep[];
  visual: StoryVisual;
  /** The last step (dimensions, downloads, request button), rendered on the server. */
  sizeStep: ReactNode;
  /** The drawing shown on the right when the last step is reached. */
  drawing: ReactNode;
  label: string;
};

/**
 * "Phom dáng → kích thước": a scroll-told introduction of the piece.
 * Desktop: the short facts on the left pass one by one while the piece turns on the
 * right (a turntable video scrubbed by the scroll, the 3D model turned by the scroll,
 * or a cross-fade between the studio photos); the last step swaps the piece for its
 * drawing. Phones and reduced motion: the same content stacked, nothing pinned.
 */
export default function ProductStory({ steps, visual, sizeStep, drawing, label }: Props) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const piece = useRef<HTMLDivElement>(null);
  const getModel = () => piece.current?.querySelector('model-viewer') ?? null;
  const total = steps.length + 1;
  const [active, setActive] = useState(0);
  const [modelReady, setModelReady] = useState(false);

  // Which step is in the middle of the screen
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = [...el.querySelectorAll<HTMLElement>('[data-step]')];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, []);

  // Load the 3D viewer once the section is near
  useEffect(() => {
    if (visual.kind !== 'model' || !root.current) return;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const w = window as unknown as { ModelViewerElement?: Record<string, string> };
        w.ModelViewerElement = { ...(w.ModelViewerElement ?? {}), dracoDecoderLocation: '/draco/' };
        await import('@google/model-viewer');
        setModelReady(true);
      },
      { rootMargin: '800px 0px' },
    );
    io.observe(root.current);
    return () => io.disconnect();
  }, [visual.kind]);

  // The scroll turns the piece (desktop, motion allowed)
  useEffect(() => {
    const el = root.current;
    if (!el || visual.kind === 'photos') return;
    const ok = window.matchMedia('(min-width: 960px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    let shown = 0;
    const target = () => {
      const r = el.querySelector<HTMLElement>('.story__steps')!.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight * 0.6);
      // the turn spans the feature steps; the last (size) step holds the end position
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.4 - r.top) / span));
      return Math.min(1, p * (total / Math.max(1, total - 1)));
    };
    const tick = () => {
      frame = 0;
      const p = target();
      shown += (p - shown) * 0.18;
      if (Math.abs(p - shown) < 0.001) shown = p;
      const v = video.current;
      if (v && v.duration) v.currentTime = shown * (v.duration - 0.05);
      const m = getModel();
      if (m) m.setAttribute('camera-orbit', `${(-30 + shown * 360).toFixed(1)}deg 76deg auto`);
      if (shown !== p) frame = requestAnimationFrame(tick);
    };
    const request = () => {
      if (ok.matches && !frame) frame = requestAnimationFrame(tick);
    };
    const mobile = () => {
      // phones: the video simply plays on a loop and the model turns by itself
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const m = getModel();
      if (m) {
        if (ok.matches || still) m.removeAttribute('auto-rotate');
        else m.setAttribute('auto-rotate', '');
      }
      const v = video.current;
      if (!v) return;
      if (ok.matches || still) v.pause();
      else v.play().catch(() => {});
    };
    mobile();
    request();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    ok.addEventListener('change', mobile);
    return () => {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      ok.removeEventListener('change', mobile);
      cancelAnimationFrame(frame);
    };
  }, [visual.kind, total, modelReady]);

  const atSize = active === total - 1;
  const photoIndex = visual.kind === 'photos' ? Math.min(active, visual.images.length - 1) : 0;

  return (
    <section ref={root} id="form" className="story" aria-label={label} data-at-size={atSize || undefined}>
      <div className="story__grid container">
        <div className="story__stage" aria-hidden="true">
          <div ref={piece} className="story__piece">
            {visual.kind === 'video' && (
              <video ref={video} className="story__video" src={visual.src} poster={visual.poster ?? undefined} muted playsInline loop preload="auto" />
            )}
            {visual.kind === 'model' &&
              (modelReady ? (
                createElement('model-viewer', {
                  src: visual.src,
                  poster: visual.poster ?? undefined,
                  alt: visual.alt,
                  class: 'story__model',
                  'camera-orbit': '-30deg 76deg auto',
                  'interaction-prompt': 'none',
                  'disable-zoom': '',
                  'shadow-intensity': '0.8',
                  'shadow-softness': '0.9',
                  exposure: '1',
                  'environment-image': 'neutral',
                  'auto-rotate': '',
                  'rotation-per-second': '14deg',
                })
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                visual.poster && <img className="story__poster" src={visual.poster} alt="" />
              ))}
            {visual.kind === 'photos' &&
              visual.images.map((im, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={im.src} className="story__photo" data-contain={visual.contain || undefined} data-on={i === photoIndex || undefined} src={im.src} alt="" loading="lazy" decoding="async" />
              ))}
          </div>
          <div className="story__drawing">{drawing}</div>
          <p className="story__count">
            <span>{String(Math.min(active + 1, total)).padStart(2, '0')}</span> / {String(total).padStart(2, '0')}
          </p>
        </div>

        <ol className="story__steps">
          {steps.map((s, i) => (
            <li key={i} className="story__step" data-step={i} data-on={active === i || undefined}>
              <span className="eyebrow">{s.eyebrow}</span>
              <h2 className="story__title" data-long={s.title.length > 70 || undefined}>{s.title}</h2>
              {s.text && <p className="prose">{s.text}</p>}
            </li>
          ))}
          <li id="size-step" tabIndex={-1} className="story__step story__step--size" data-step={total - 1} data-on={atSize || undefined}>
            {sizeStep}
            <div className="story__drawing story__drawing--inline">{drawing}</div>
          </li>
        </ol>
      </div>
    </section>
  );
}
