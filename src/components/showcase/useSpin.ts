'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ShowcaseProduct } from '@/lib/content';

const TILT = 10; // degrees either way, when there is no turntable
export const TILT_STEPS = 12;
const BACK = 900;

/**
 * Turning the active piece, driven by its data:
 *  - 12 or more frames (spin-01.webp…): a turntable, dragging steps through the frames;
 *  - fewer: a slight 3D tilt (±10°), cross-fading between the pictures there are. It does not pretend to be a full turn.
 * `frame` is the frame shown (or the step of the tilt, 0–11): the notes use it.
 */
export function useSpin(stage: React.RefObject<HTMLElement | null>, product: ShowcaseProduct, mainPicture: boolean) {
  const frames = mainPicture ? product.frames : [];
  const full = frames.length >= 12;
  const rest = full ? product.startFrame : Math.floor((TILT_STEPS - 1) / 2);
  const [frame, setFrame] = useState(rest);
  const s = useRef({ value: 0, target: 0, velocity: 0, held: false, raf: 0, shown: rest });
  const images = useRef<HTMLImageElement[]>([]);

  // The first frame is on screen already; the others follow once the page is idle.
  const key = `${product.slug}:${frames.length}`;
  useEffect(() => {
    if (frames.length < 2) return;
    const id = window.setTimeout(() => {
      images.current = frames.map((src) => {
        const i = new window.Image();
        i.decoding = 'async';
        i.src = src;
        return i;
      });
    }, 500);
    return () => {
      window.clearTimeout(id);
      images.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the list
  }, [key]);

  // A new piece always starts at rest.
  useEffect(() => {
    const now = s.current;
    cancelAnimationFrame(now.raf);
    Object.assign(now, { value: 0, target: 0, velocity: 0, held: false, shown: rest });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follows the piece
    setFrame(rest);
    return () => cancelAnimationFrame(now.raf);
  }, [key, rest]);

  const paint = useCallback(() => {
    const now = s.current;
    const img = stage.current?.querySelector<HTMLImageElement>('.showcase__slide:not([aria-hidden]) .piece[data-shown] > img');
    if (!img) return;
    let f: number;
    if (full) {
      const n = frames.length;
      f = ((Math.round(product.startFrame + now.value) % n) + n) % n;
      const next = images.current[f];
      if (f !== now.shown && next?.complete) img.src = next.src;
    } else {
      f = Math.min(TILT_STEPS - 1, Math.max(0, Math.floor(((now.value + TILT) / (2 * TILT)) * TILT_STEPS - 0.001)));
      img.style.transform = now.value ? `perspective(1400px) rotateY(${now.value.toFixed(2)}deg)` : '';
      if (frames.length > 1) {
        const pick = images.current[Math.min(frames.length - 1, Math.floor((f / TILT_STEPS) * frames.length))];
        if (pick?.complete && img.src !== pick.src) {
          img.animate([{ opacity: 0.4 }, { opacity: 1 }], 250);
          img.src = pick.src;
        }
      }
    }
    if (f !== now.shown) {
      now.shown = f;
      setFrame(f);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the list
  }, [key, full, stage, product.startFrame]);

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const begin = () => {
    const now = s.current;
    cancelAnimationFrame(now.raf);
    Object.assign(now, { target: now.value, velocity: 0, held: true });
    const tick = () => {
      if (!now.held) return;
      now.target += now.velocity; // a little momentum after a quick drag
      now.velocity *= 0.9;
      if (!full) now.target = Math.max(-TILT, Math.min(TILT, now.target));
      now.value += (now.target - now.value) * (reduced() ? 1 : 0.16);
      paint();
      now.raf = requestAnimationFrame(tick);
    };
    now.raf = requestAnimationFrame(tick);
  };

  const drag = (dx: number) => {
    const now = s.current;
    const perPixel = full ? (frames.length / 520) * 1 : 0.07;
    now.target += dx * perPixel;
    now.velocity = reduced() ? 0 : dx * perPixel * 0.12;
  };

  const release = () => {
    const now = s.current;
    now.held = false;
    cancelAnimationFrame(now.raf);
    // home the short way round
    const n = frames.length;
    const from = full ? ((((now.value + n / 2) % n) + n) % n) - n / 2 : now.value;
    if (reduced()) {
      now.value = 0;
      paint();
      return;
    }
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / BACK);
      now.value = k === 1 ? 0 : from * Math.pow(1 - k, 3);
      paint();
      if (k < 1) now.raf = requestAnimationFrame(tick);
    };
    now.raf = requestAnimationFrame(tick);
  };

  return { frame, begin, drag, release };
}
