'use client';

import { createElement, useEffect, useRef, useState, type ReactNode } from 'react';
import BambooGrove from './product/BambooGrove';
import FallingLeaves from './product/FallingLeaves';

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
  /** Approved overall size: with a 3D model, the last step keeps the model at 3/4 and draws these on it. */
  dims?: { width: number | null; depth: number | null; height: number | null } | null;
  dimLabels?: { width: string; depth: string; height: string; mm: string };
};

type Vec = { x: number; y: number; z: number };
type ModelEl = HTMLElement & {
  getDimensions?: () => Vec;
  getBoundingBoxCenter?: () => Vec;
  queryHotspot?: (name: string) => { canvasPosition: Vec } | null;
  loaded?: boolean;
};
const DIM_KEYS = ['width', 'depth', 'height'] as const;
const fmt = (n: number) => n.toLocaleString('en-US').replace(/,/g, ' ');

/**
 * "Phom dáng → kích thước": a scroll-told introduction of the piece.
 * Desktop: the short facts on the left pass one by one while the piece turns on the
 * right (a turntable video scrubbed by the scroll, the 3D model turned by the scroll,
 * or a cross-fade between the studio photos); the last step swaps the piece for its
 * drawing. Phones and reduced motion: the same content stacked, nothing pinned.
 */
export default function ProductStory({ steps, visual, sizeStep, drawing, label, dims = null, dimLabels }: Props) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const piece = useRef<HTMLDivElement>(null);
  const dimsSvg = useRef<SVGSVGElement>(null);
  const getModel = () => (piece.current?.querySelector('model-viewer') ?? null) as ModelEl | null;
  const total = steps.length + 1;
  const [active, setActive] = useState(0);
  const [modelReady, setModelReady] = useState(false);
  const [box, setBox] = useState<{ min: Vec; max: Vec } | null>(null);
  const showDims = visual.kind === 'model' && !!dims && !!(dims.width || dims.depth || dims.height);
  const atSizeRef = useRef(false);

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

  // Once the model has loaded, read its bounding box to anchor the dimension lines
  useEffect(() => {
    if (!showDims || !modelReady) return;
    const m = getModel();
    if (!m) return;
    const read = () => {
      const c = m.getBoundingBoxCenter?.();
      const d = m.getDimensions?.();
      if (!c || !d) return;
      setBox({ min: { x: c.x - d.x / 2, y: c.y - d.y / 2, z: c.z - d.z / 2 }, max: { x: c.x + d.x / 2, y: c.y + d.y / 2, z: c.z + d.z / 2 } });
    };
    if (m.loaded) read();
    m.addEventListener('load', read);
    return () => m.removeEventListener('load', read);
  }, [showDims, modelReady]);

  // Dimension lines follow the hotspots as the camera moves
  useEffect(() => {
    if (!box) return;
    const m = getModel();
    if (!m) return;
    const draw = () => {
      const svg = dimsSvg.current;
      if (!svg || !m.queryHotspot) return;
      for (const k of DIM_KEYS) {
        const a = m.queryHotspot(`hotspot-dim-${k}-a`);
        const b = m.queryHotspot(`hotspot-dim-${k}-b`);
        const g = svg.querySelector(`[data-k="${k}"]`);
        if (!a || !b || !g) continue;
        const [x1, y1, x2, y2] = [a.canvasPosition.x, a.canvasPosition.y, b.canvasPosition.x, b.canvasPosition.y];
        g.querySelector('.dim-line')?.setAttribute('d', `M${x1} ${y1}L${x2} ${y2}`);
        // short ticks at both ends, square to the line
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const nx = (-(y2 - y1) / len) * 6;
        const ny = ((x2 - x1) / len) * 6;
        g.querySelector('.dim-ticks')?.setAttribute('d', `M${x1 - nx} ${y1 - ny}L${x1 + nx} ${y1 + ny}M${x2 - nx} ${y2 - ny}L${x2 + nx} ${y2 + ny}`);
      }
    };
    draw();
    m.addEventListener('camera-change', draw);
    window.addEventListener('resize', draw);
    return () => {
      m.removeEventListener('camera-change', draw);
      window.removeEventListener('resize', draw);
    };
  }, [box]);

  // The scroll turns the piece (desktop, motion allowed)
  useEffect(() => {
    const el = root.current;
    if (!el || visual.kind === 'photos') return;
    const ok = window.matchMedia('(min-width: 960px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    let shown = 0;
    let zoom = 105; // camera distance, % of the framing radius; eases out at the size step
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
      const z = atSizeRef.current && showDims ? 135 : 105;
      zoom += (z - zoom) * 0.18;
      if (Math.abs(z - zoom) < 0.05) zoom = z;
      if (m) m.setAttribute('camera-orbit', `${(-30 + shown * 360).toFixed(1)}deg 76deg ${zoom.toFixed(1)}%`);
      if (shown !== p || zoom !== z) frame = requestAnimationFrame(tick);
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
    window.addEventListener('vb:story-size', request);
    return () => {
      window.removeEventListener('vb:story-size', request);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      ok.removeEventListener('change', mobile);
      cancelAnimationFrame(frame);
    };
  }, [visual.kind, total, modelReady, showDims]);

  const atSize = active === total - 1;
  useEffect(() => {
    atSizeRef.current = atSize;
    window.dispatchEvent(new Event('vb:story-size'));
  }, [atSize]);
  const off = box ? Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z) * 0.07 : 0;
  const ends: Record<(typeof DIM_KEYS)[number], [Vec, Vec]> | null = box && {
    // at the 3/4 view: width along the front bottom edge, depth along the right bottom edge,
    // height up the back-left corner (the outer edge of the silhouette)
    width: [{ x: box.min.x, y: box.min.y, z: box.max.z + off }, { x: box.max.x, y: box.min.y, z: box.max.z + off }],
    depth: [{ x: box.max.x + off, y: box.min.y, z: box.max.z }, { x: box.max.x + off, y: box.min.y, z: box.min.z }],
    height: [{ x: box.min.x - off, y: box.min.y, z: box.min.z }, { x: box.min.x - off, y: box.max.y, z: box.min.z }],
  };
  const pos = (v: Vec) => `${v.x}m ${v.y}m ${v.z}m`;
  const hotspots =
    showDims && ends && dims && dimLabels
      ? DIM_KEYS.filter((k) => dims[k]).flatMap((k) => {
          const [a, b] = ends[k];
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
          return [
            createElement('div', { key: `${k}-a`, slot: `hotspot-dim-${k}-a`, 'data-position': pos(a), className: 'dim-anchor' }),
            createElement('div', { key: `${k}-b`, slot: `hotspot-dim-${k}-b`, 'data-position': pos(b), className: 'dim-anchor' }),
            createElement(
              'div',
              { key: k, slot: `hotspot-dim-${k}`, 'data-position': pos(mid), className: 'dim-label', 'data-k': k },
              `${dimLabels[k]} ${fmt(dims[k] as number)} ${dimLabels.mm}`,
            ),
          ];
        })
      : null;
  const photoIndex = visual.kind === 'photos' ? Math.min(active, visual.images.length - 1) : 0;

  return (
    <section
      ref={root}
      id="form"
      className="story"
      aria-label={label}
      data-at-size={(atSize && !showDims) || undefined}
      data-dims-on={(atSize && showDims) || undefined}
    >
      <BambooGrove />
      <FallingLeaves />
      <div className="story__grid container">
        <div className="story__stage" aria-hidden="true">
          <div ref={piece} className="story__piece">
            {/* lines sit under the model, so the piece itself hides what is behind it */}
            {showDims && (
              <svg ref={dimsSvg} className="story__dims" aria-hidden="true">
                {DIM_KEYS.filter((k) => dims?.[k]).map((k) => (
                  <g key={k} data-k={k}>
                    <path className="dim-line" />
                    <path className="dim-ticks" />
                  </g>
                ))}
              </svg>
            )}
            {visual.kind === 'video' && (
              <video ref={video} className="story__video" src={visual.src} poster={visual.poster ?? undefined} muted playsInline loop preload="auto" />
            )}
            {visual.kind === 'model' &&
              (modelReady ? (
                createElement(
                  'model-viewer',
                  {
                  src: visual.src,
                  poster: visual.poster ?? undefined,
                  alt: visual.alt,
                  class: 'story__model',
                  'camera-orbit': '-30deg 76deg auto',
                  'max-camera-orbit': 'auto auto 160%',
                  'interaction-prompt': 'none',
                  'disable-zoom': '',
                  'shadow-intensity': '0.8',
                  'shadow-softness': '0.9',
                  exposure: '0.92',
                  'environment-image': 'neutral',
                  'auto-rotate': '',
                  'rotation-per-second': '14deg',
                  },
                  hotspots,
                )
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
