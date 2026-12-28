'use client';

import { createElement, useEffect, useRef, useState } from 'react';
import ProductHotspots, { type HotspotNote } from '@/components/showcase/ProductHotspots';

type Labels = { rotate: string; zoomIn: string; zoomOut: string; fullscreen: string; reset: string; hint: string; label: string };
/** Set on the Products page showcase: no wheel zoom (the page keeps scrolling), zoom and reset buttons only. */
type Showcase = {
  variant: string | null;
  notes: HotspotNote[];
  /** formOnly: the file has no textures, so it shows the shape but not the real materials. */
  onReady: (formOnly: boolean) => void;
  onTurn: () => void;
  onFail: () => void;
};
type Orbit = { theta: number; phi: number; radius: number };
type ModelEl = HTMLElement & { getCameraOrbit?: () => Orbit; jumpCameraToGoal?: () => void };

const HOME = { theta: -30, phi: 76, radius: 105 }; // 3/4 front view, as in the catalogue photos

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONS = {
  rotate: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5',
  zoomIn: 'M10.5 3.5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M10.5 7.5v6M7.5 10.5h6M15.5 15.5 20.5 20.5',
  zoomOut: 'M10.5 3.5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M7.5 10.5h6M15.5 15.5 20.5 20.5',
  fullscreen: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  reset: 'M4 12a8 8 0 1 0 2.34-5.66M4 4v4.5h4.5M12 9v3l2 2',
};

/**
 * Interactive 3D viewer: drag to turn (all the way round, and up/down within limits), scroll or
 * pinch to zoom, damped camera, reset, full screen, optional auto-rotate (off until chosen).
 * Vertical swipes on touch screens still scroll the page. Without a model: the 3/4 studio photo,
 * and no controls.
 */
export default function InteractiveProductViewer({
  model,
  fallback,
  alt,
  labels,
  showcase,
}: {
  model: { src: string; poster: string | null } | null;
  fallback: string | null;
  alt: string;
  labels: Labels;
  showcase?: Showcase;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [spin, setSpin] = useState(false);
  const [full, setFull] = useState(false);
  const nudge = useRef(0);
  const get = () => (holder.current?.querySelector('model-viewer') ?? null) as ModelEl | null;

  useEffect(() => {
    if (!model || !wrap.current) return;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const w = window as unknown as { ModelViewerElement?: Record<string, string> };
        w.ModelViewerElement = { ...(w.ModelViewerElement ?? {}), dracoDecoderLocation: '/draco/' };
        await import('@google/model-viewer');
        setReady(true);
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(wrap.current);
    return () => io.disconnect();
  }, [model]);

  const events = useRef(showcase);
  useEffect(() => {
    events.current = showcase;
  });
  useEffect(() => {
    const m = get();
    if (!ready || !m || !events.current) return;
    const onLoad = () => {
      // the model's own material variant, when the file carries one of that name
      const v = events.current?.variant;
      const { availableVariants, model: scene } = m as ModelEl & {
        availableVariants?: string[];
        model?: { materials: { pbrMetallicRoughness: { baseColorTexture: { texture: unknown } | null } }[] };
      };
      const names = availableVariants ?? [];
      if (v && names.includes(v)) m.setAttribute('variant-name', v);
      events.current?.onReady(!!scene && scene.materials.every((x) => !x.pbrMetallicRoughness.baseColorTexture?.texture));
    };
    const onError = () => events.current?.onFail();
    const onCamera = (e: Event) => {
      if ((e as CustomEvent<{ source?: string }>).detail?.source === 'user-interaction') events.current?.onTurn();
    };
    m.addEventListener('load', onLoad);
    m.addEventListener('error', onError);
    m.addEventListener('camera-change', onCamera);
    return () => {
      m.removeEventListener('load', onLoad);
      m.removeEventListener('error', onError);
      m.removeEventListener('camera-change', onCamera);
    };
  }, [ready]);

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  const orbit = (o: { theta: number; phi: number; radius: number }, unit: 'deg' | 'rad', r: '%' | 'm') =>
    `${o.theta}${unit} ${o.phi}${unit} ${o.radius}${r}`;
  const zoom = (k: number) => {
    const m = get();
    const o = m?.getCameraOrbit?.();
    if (!m || !o) return;
    m.setAttribute('camera-orbit', orbit({ ...o, radius: +(o.radius * k).toFixed(4) }, 'rad', 'm'));
  };
  const reset = () => {
    const m = get();
    if (!m) return;
    // a tiny alternating offset makes the attribute change even when it was already "home"
    nudge.current = nudge.current ? 0 : 0.001;
    m.setAttribute('camera-orbit', orbit({ ...HOME, theta: HOME.theta + nudge.current }, 'deg', '%'));
    setSpin(false);
  };
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void wrap.current?.requestFullscreen?.();
  };

  if (!model) {
    return (
      <div className="viewer viewer--photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {fallback && <img className="viewer__photo" src={fallback} alt={alt} loading="lazy" decoding="async" />}
      </div>
    );
  }

  return (
    <div ref={wrap} className="viewer" data-full={full || undefined}>
      <div ref={holder} className="viewer__stage">
        {ready ? (
          createElement('model-viewer', {
            'disable-zoom': showcase ? '' : undefined,
            'disable-pan': showcase ? '' : undefined,
            'disable-tap': showcase ? '' : undefined,
            src: model.src,
            poster: showcase ? undefined : (model.poster ?? undefined),
            alt,
            class: 'viewer__model',
            'camera-controls': '',
            'touch-action': 'pan-y',
            'camera-orbit': orbit(HOME, 'deg', '%'),
            'min-camera-orbit': 'auto 20deg auto',
            'max-camera-orbit': 'auto 100deg 220%',
            'interpolation-decay': '140',
            'orbit-sensitivity': '0.8',
            'interaction-prompt': 'none',
            'shadow-intensity': '0.7',
            'shadow-softness': '1',
            exposure: '0.92',
            'environment-image': 'neutral',
            'auto-rotate': spin ? '' : undefined,
            'auto-rotate-delay': '0',
            'rotation-per-second': '12deg',
          }, showcase?.notes.length ? <ProductHotspots notes={showcase.notes} /> : undefined)
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          !showcase && model.poster && <img className="viewer__photo" src={model.poster} alt="" />
        )}
      </div>
      <div className="viewer__bar">
        <div className="viewer__controls" role="toolbar" aria-label={labels.label}>
          {!showcase && (
            <button type="button" onClick={() => setSpin((v) => !v)} aria-pressed={spin} aria-label={labels.rotate} title={labels.rotate}>
              <Icon d={ICONS.rotate} />
            </button>
          )}
          <button type="button" onClick={() => zoom(0.8)} aria-label={labels.zoomIn} title={labels.zoomIn}>
            <Icon d={ICONS.zoomIn} />
          </button>
          <button type="button" onClick={() => zoom(1.25)} aria-label={labels.zoomOut} title={labels.zoomOut}>
            <Icon d={ICONS.zoomOut} />
          </button>
          {!showcase && (
            <button type="button" onClick={fullscreen} aria-pressed={full} aria-label={labels.fullscreen} title={labels.fullscreen}>
              <Icon d={ICONS.fullscreen} />
            </button>
          )}
          <button type="button" onClick={reset} aria-label={labels.reset} title={labels.reset}>
            <Icon d={ICONS.reset} />
          </button>
        </div>
        {!showcase && <p className="viewer__hint">{labels.hint}</p>}
      </div>
    </div>
  );
}
