'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import type { ShowcasePicture, ShowcaseProduct } from '@/lib/content';
import type { ShowcaseView } from './ProductShowcase';

const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
const SLIDE = 850;
const SCALE = 800;
const DRAG = 8; // px before a press counts as a drag
const SWIPE = 56; // px before a drag changes the piece

const shiftOf = (el: HTMLElement) => new DOMMatrix(getComputedStyle(el).transform).m41;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Wide pieces are limited by width, upright ones by height; small ones stay a little smaller. */
function sizing(p: ShowcaseProduct, pic: ShowcasePicture) {
  const tallest = p.size ? Math.max(p.size[0], p.size[2]) : 800;
  const k = pic.kind === 'photo' ? 1 : Math.min(1, Math.max(0.72, Math.pow(tallest / 900, 0.3)));
  const wide = /^(sofas|tables|coffee-tables|shelving|umbrellas)$/.test(p.category);
  return {
    '--ar': (pic.w / pic.h).toFixed(4),
    '--hk': k.toFixed(3),
    '--wk': wide ? 0.42 : 0.4,
    '--nh': `${Math.round(pic.h * 1.3)}px`, // never blown up past what the file can carry
    '--base': pic.base,
    '--sl': pic.left,
    '--sr': pic.right,
  } as React.CSSProperties;
}

function Piece({ product, pic, shown, alt }: { product: ShowcaseProduct; pic: ShowcasePicture; shown: boolean; alt: string }) {
  return (
    <span className="piece" data-kind={pic.kind} data-grounded={pic.shadow || undefined} data-shown={shown || undefined} style={sizing(product, pic)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized and converted by scripts/showcase-assets.mjs */}
      <img src={pic.src} alt={shown ? alt : ''} draggable={false} decoding="async" style={pic.kind === 'photo' ? { objectPosition: pic.focus } : undefined} />
    </span>
  );
}

/**
 * The stage: the active piece in the centre; on a change the old one slides out while the new one
 * slides in (850 ms), each growing to or shrinking from 90 %. Dragging or swiping the stage steps
 * to the next piece, except on a 3D model, where dragging turns the model. Only the pieces that are
 * moving, plus the active one, are in the page.
 */
export default function ProductHorizontalCarousel({
  products,
  view,
  variantOf,
  hrefOf,
  turned,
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
  onStep: (dir: 1 | -1) => void;
  onGone: (index: number) => void;
  onOpen: (e: React.MouseEvent) => void;
  onIntent: () => void;
  viewer: React.ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: number; x: number; y: number; on: boolean } | null>(null);
  const dragged = useRef(false);
  const timers = useRef(new Map<number, number>());
  const [grabbing, setGrabbing] = useState(false);
  const slide = (i: number) => stage.current?.querySelector<HTMLElement>(`[data-slide="${i}"]`) ?? null;

  useLayoutEffect(() => {
    if (!view.run) return;
    const entering = slide(view.active);
    const left = view.leaving[view.leaving.length - 1];
    const leaving = left === undefined ? null : slide(left);
    const width = stage.current?.clientWidth ?? window.innerWidth;
    window.clearTimeout(timers.current.get(view.active)); // it is needed again
    const move = still() ? 0 : SLIDE;
    const grow = still() ? 0 : SCALE;

    if (entering) {
      // Still sliding out from an earlier change? Then it carries on from where it is.
      const from = entering.dataset.moved !== undefined ? shiftOf(entering) : view.dir * width;
      entering.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      entering.dataset.moved = '';
      entering.animate([{ transform: `translate3d(${from}px,0,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: move, easing: EASE });
      entering.firstElementChild?.animate([{ scale: 0.9 }, { scale: 1 }], { duration: grow, easing: EASE });
    }
    if (leaving) {
      const from = shiftOf(leaving);
      leaving.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      leaving.style.transform = '';
      leaving.dataset.moved = '';
      leaving.animate([{ transform: `translate3d(${from}px,0,0)` }, { transform: `translate3d(${-view.dir * width}px,0,0)` }], {
        duration: move,
        easing: EASE,
        fill: 'forwards',
      });
      leaving.firstElementChild?.animate([{ scale: 1 }, { scale: 0.9 }], { duration: grow, easing: EASE, fill: 'forwards' });
      // by the clock, so a page in the background is tidied up too
      timers.current.set(
        left,
        window.setTimeout(() => onGone(left), move + 40),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one move per run
  }, [view.run]);

  // Back to the centre after a drag that was too short.
  const settle = () => {
    const el = slide(view.active);
    if (!el) return;
    const from = shiftOf(el);
    el.style.transform = '';
    if (from && !still()) el.animate([{ transform: `translate3d(${from}px,0,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: 350, easing: EASE });
  };

  // Drag / swipe on the stage only; vertical touch scrolling stays the page's (touch-action: pan-y).
  const onPointerDown = (e: React.PointerEvent) => {
    dragged.current = false;
    if (e.button !== 0 || (e.target as HTMLElement).closest('[data-viewer]')) return;
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    if (!p.on) {
      if (Math.abs(dx) < DRAG || Math.abs(dx) < Math.abs(e.clientY - p.y)) return;
      p.on = true;
      dragged.current = true;
      setGrabbing(true);
      stage.current?.setPointerCapture(e.pointerId);
    }
    const el = slide(view.active);
    if (el && !view.leaving.length) el.style.transform = `translate3d(${dx * 0.6}px,0,0)`;
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    setGrabbing(false);
    if (!p?.on) return;
    const dx = e.clientX - p.x;
    if (e.type === 'pointerup' && Math.abs(dx) > SWIPE && products.length > 1) onStep(dx < 0 ? 1 : -1);
    else settle();
  };
  // Letting go after a drag must not open the product page.
  const onClickCapture = (e: React.MouseEvent) => {
    if (!dragged.current) return;
    dragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      ref={stage}
      className="showcase__stage"
      data-grabbing={grabbing || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClickCapture={onClickCapture}
    >
      {[...view.leaving, view.active].map((i) => {
        const p = products[i];
        const on = i === view.active;
        const own = p.variants.find((v) => v.key === variantOf(p))?.picture ?? null;
        return (
          <div key={p.slug} className="showcase__slide" data-slide={i} data-turned={(on && turned) || undefined} aria-hidden={on ? undefined : true}>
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
                {p.picture && <Piece product={p} pic={p.picture} shown={!own} alt={p.title} />}
                {own && <Piece key={own.src} product={p} pic={own} shown alt={p.title} />}
              </Link>
              {on && viewer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
