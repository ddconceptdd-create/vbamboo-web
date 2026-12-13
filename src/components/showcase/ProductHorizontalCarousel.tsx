'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ShowcasePicture, ShowcaseProduct } from '@/lib/content';
import ProductCallouts from './ProductCallouts';
import type { ShowcaseView } from './ProductShowcase';
import { useSpin } from './useSpin';

export const MOVE = 900;
// Slug keys. Offsets are in CSS pixels before motion.
const TUNE: Record<string, { scale?: number; ox?: number; oy?: number }> = {};
const HOLD = 180; // ms of holding before the piece can be turned (mouse)
const HOLD_TOUCH = 250;
const CLICK = 5; // px: less than this is a click
const DRAG = 8; // px before a press beside the piece counts as a swipe
const SWIPE = 48;

const timing = (el: Element, token: string, fallback: number) => {
  const style = getComputedStyle(el);
  return {
    easing: style.getPropertyValue('--ease-luxury').trim() || 'ease-out',
    duration: parseFloat(style.getPropertyValue(token)) || fallback,
  };
};
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Wide pieces are limited by width, upright ones by height; small ones stay a little smaller. */
function sizing(p: ShowcaseProduct, pic: ShowcasePicture) {
  const tallest = p.size ? Math.max(p.size[0], p.size[2]) : 800;
  const k = pic.kind === 'photo' ? 1 : Math.min(1, Math.max(0.72, Math.pow(tallest / 900, 0.3)));
  const { scale = 1, ox = 0, oy = 0 } = TUNE[p.slug] ?? {};
  return {
    '--ar': pic.w / pic.h,
    '--hk': k,
    '--nh': `${Math.round(pic.h * 1.3)}px`,
    '--scale': scale,
    '--ox': `${ox}px`,
    '--oy': `${oy}px`,
    '--base': pic.base,
    '--sl': pic.left,
    '--sr': pic.right,
  } as React.CSSProperties;
}

function Piece({ product, pic, shown, alt, children }: { product: ShowcaseProduct; pic: ShowcasePicture; shown: boolean; alt: string; children?: React.ReactNode }) {
  return (
    <span className="piece" data-kind={pic.kind} data-grounded={pic.shadow || undefined} data-shown={shown || undefined} style={sizing(product, pic)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized and converted by scripts/showcase-assets.mjs */}
      <img src={pic.src} alt={shown ? alt : ''} draggable={false} decoding="async" fetchPriority={shown ? 'high' : undefined} style={pic.kind === 'photo' ? { objectPosition: pic.focus } : undefined} />
      {pic.kind === 'cutout' && (
        // eslint-disable-next-line @next/next/no-img-element -- the same file again, mirrored faintly as the floor's reflection
        <img className="piece__mirror" src={pic.src} alt="" aria-hidden="true" draggable={false} decoding="async" loading="lazy" />
      )}
      {children}
    </span>
  );
}

type Press = { id: number; x: number; y: number; lastX: number; onPiece: boolean; touch: boolean; mode: 'idle' | 'swipe' | 'explore'; timer: number };

export default function ProductHorizontalCarousel({
  products,
  view,
  variantOf,
  hrefOf,
  turned,
  exploring,
  onExplore,
  onStep,
  onGone,
  onOpen,
  onIntent,
  viewer,
}: {
  products: ShowcaseProduct[];
  view: ShowcaseView;
  variantOf: (p: ShowcaseProduct) => string | null;
  hrefOf: (p: ShowcaseProduct) => string;
  turned: boolean;
  exploring: boolean;
  onExplore: (v: boolean) => void;
  onStep: (dir: 1 | -1) => void;
  onGone: (index: number) => void;
  onOpen: (e: React.MouseEvent) => void;
  onIntent: () => void;
  viewer: React.ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const press = useRef<Press | null>(null);
  const dragged = useRef(false);
  const [grabbing, setGrabbing] = useState(false);
  const product = products[view.active];
  const ownPicture = product.variants.find((v) => v.key === variantOf(product))?.picture ?? null;
  const spin = useSpin(stage, product, !ownPicture);
  const left = view.leaving[0];
  const moving = left !== undefined;

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el || left === undefined) return;
    const incoming = el.querySelector<HTMLElement>(`[data-slide="${view.active}"]`);
    const outgoing = el.querySelector<HTMLElement>(`[data-slide="${left}"]`);
    if (!incoming || !outgoing) return;

    let cancelled = false;
    let timer = 0;
    const animations: Animation[] = [];
    const play = () => {
      if (cancelled) return;
      window.clearTimeout(timer);
      const options = timing(el, '--duration-product', MOVE);
      if (still()) {
        timer = window.setTimeout(() => onGone(left), 0);
        return;
      }
      const x = view.dir * (parseFloat(getComputedStyle(el).getPropertyValue('--travel')) || 24);
      const from = getComputedStyle(outgoing).transform;
      outgoing.getAnimations().forEach((a) => a.cancel());
      animations.push(
        outgoing.animate([
          { opacity: 1, transform: from },
          { opacity: 0, transform: 'scale(0.97)' },
        ], { ...options, fill: 'both' }),
        incoming.animate([
          { opacity: 0, transform: `translateX(${x}px) scale(1.03)` },
          { opacity: 1, transform: 'none' },
        ], { ...options, fill: 'both' }),
      );
      timer = window.setTimeout(() => onGone(left), options.duration + 30);
    };
    const image = incoming.querySelector<HTMLImageElement>('.piece[data-shown] > img');
    if (image) {
      const timeout = new Promise<void>((resolve) => { timer = window.setTimeout(resolve, 3000); });
      void Promise.race([image.decode(), timeout]).then(play, play);
    } else {
      play();
    }
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      animations.forEach((a) => a.cancel());
    };
  }, [view.active, view.dir, view.run, left, onGone]);

  const currentSlide = () => stage.current?.querySelector<HTMLElement>(`[data-slide="${view.active}"]`);
  const settle = () => {
    const el = currentSlide();
    if (!el) return;
    const from = el.style.transform;
    el.style.transform = '';
    if (from && !still()) el.animate([{ transform: from }, { transform: 'none' }], timing(el, '--duration-hover', 350));
  };

  const explore = (p: Press) => {
    window.clearTimeout(p.timer);
    if (p.mode !== 'idle') return;
    p.mode = 'explore';
    p.lastX = p.x;
    dragged.current = true;
    try {
      stage.current?.setPointerCapture(p.id);
    } catch {
      // the pointer is already gone
    }
    spin.begin();
    onExplore(true);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    dragged.current = false;
    if (moving || (e.target as HTMLElement).closest('[data-viewer]')) return;
    const touch = e.pointerType !== 'mouse';
    const onPiece = !turned && !!(e.target as HTMLElement).closest('.piece');
    const p: Press = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, onPiece, touch, mode: 'idle', timer: 0 };
    press.current = p;
    if (onPiece && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) p.timer = window.setTimeout(() => explore(p), touch ? HOLD_TOUCH : HOLD);
    if (ring.current) ring.current.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (p.mode === 'idle') {
      if (p.onPiece && !p.touch) {
        if (Math.hypot(dx, dy) < CLICK) return;
        explore(p); // dragging the piece with the mouse turns it at once
      } else {
        if (Math.hypot(dx, dy) >= DRAG) window.clearTimeout(p.timer);
        if (Math.abs(dx) < DRAG || Math.abs(dx) < Math.abs(dy)) return;
        p.mode = 'swipe';
        dragged.current = true;
        setGrabbing(true);
        stage.current?.setPointerCapture(e.pointerId);
      }
    }
    if (p.mode === 'explore') {
      spin.drag(e.clientX - p.lastX);
      p.lastX = e.clientX;
    } else if (p.mode === 'swipe') {
      const el = currentSlide();
      if (el && !still()) el.style.transform = `translateX(${20 * Math.tanh(dx / 52)}px)`;
    }
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    window.clearTimeout(p.timer);
    setGrabbing(false);
    if (p.mode === 'explore') {
      spin.release();
      onExplore(false);
    } else if (p.mode === 'swipe') {
      const dx = e.clientX - p.x;
      if (e.type === 'pointerup' && Math.abs(dx) > SWIPE && products.length > 1) onStep(dx < 0 ? 1 : -1);
      else settle();
    }
  };
  // Letting go after a hold or a drag must not open the product page.
  const onClickCapture = (e: React.MouseEvent) => {
    if (!dragged.current || e.detail === 0) return;
    dragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  // Touch: once the piece is held, the finger turns it instead of scrolling; no long-press menu.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onTouchMove = (e: TouchEvent) => {
      if (press.current?.mode === 'explore' && e.cancelable) e.preventDefault();
    };
    const onMenu = (e: Event) => {
      if (press.current?.touch || press.current?.mode === 'explore') e.preventDefault();
    };
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('contextmenu', onMenu);
    return () => {
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('contextmenu', onMenu);
      window.clearTimeout(press.current?.timer);
    };
  }, []);

  // The small ring that trails the cursor while the piece is held (mouse only).
  useEffect(() => {
    const el = ring.current;
    if (!exploring || !el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const m = new DOMMatrix(getComputedStyle(el).transform);
    let [x, y] = [m.m41, m.m42];
    let [tx, ty] = [x, y];
    const k = still() ? 1 : 0.16;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
    };
    const tick = () => {
      x += (tx - x) * k;
      y += (ty - y) * k;
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', onMove);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [exploring]);

  return (
    <>
      <div
        ref={stage}
        className="showcase__stage"
        data-grabbing={grabbing || exploring || undefined}
        data-moving={moving || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={(e) => { if (e.target === e.currentTarget) onPointerEnd(e); }}
        onClickCapture={onClickCapture}
      >
        {[...view.leaving, view.active].map((i) => {
          const p = products[i];
          const on = i === view.active;
          const own = p.variants.find((v) => v.key === variantOf(p))?.picture ?? null;
          const callouts = on && <ProductCallouts notes={p.hotspots} frame={exploring ? spin.frame : -1} />;
          return (
            <div key={p.slug} className="showcase__slide" data-slide={i} data-turned={(on && turned) || undefined} aria-hidden={on ? undefined : true} inert={!on}>
              <div className="showcase__figure">
                <Link
                  href={hrefOf(p)}
                  className="showcase__link"
                  prefetch={false}
                  tabIndex={on ? undefined : -1}
                  aria-label={p.title}
                  draggable={false}
                  onClick={onOpen}
                  onPointerEnter={onIntent}
                  onFocus={onIntent}
                >
                  {p.picture && (
                    <Piece product={p} pic={p.picture} shown={!own} alt={p.title}>
                      {!own && callouts}
                    </Piece>
                  )}
                  {own && (
                    <Piece key={own.src} product={p} pic={own} shown alt={p.title}>
                      {callouts}
                    </Piece>
                  )}
                </Link>
                {on && viewer}
              </div>
            </div>
          );
        })}
      </div>
      <span ref={ring} className="showcase__ring" data-on={exploring || undefined} aria-hidden="true" />
    </>
  );
}