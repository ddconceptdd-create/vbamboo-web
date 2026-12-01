'use client';

import { useEffect, type RefObject } from 'react';

type Props = {
  root: RefObject<HTMLElement | null>;
  /** Vertical gestures only change collections in the overview. */
  enabled: boolean;
  /** A slide is moving. */
  isBusy: () => boolean;
  canGo: (dir: 1 | -1) => boolean;
  go: (dir: 1 | -1) => void;
  children: React.ReactNode;
};

/** The frame fills the screen: only then does a gesture belong to the slider. */
const inPlace = (el: HTMLElement) => Math.abs(el.getBoundingClientRect().top) < 24;

/**
 * Stack of full-screen collections. Wheel, swipe and arrow keys move one
 * collection at a time, only while the frame fills the screen and only when there
 * is another collection in that direction: before the first and after the last
 * one, the page simply scrolls.
 */
export default function VerticalCollectionSlider({ root, enabled, isBusy, canGo, go, children }: Props) {
  useEffect(() => {
    const el = root.current;
    if (!el || !enabled) return;

    /* Wheel and trackpad. One gesture = one step: the tail of a trackpad fling is swallowed. */
    let last = -1e6; // time of the last wheel event
    let size = 0; // and its strength
    let held: 'no' | 'stepped' | 'scrolling' = 'no'; // what this gesture has already done
    let stepAt = -1e6;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const now = e.timeStamp;
      const d = Math.abs(e.deltaY);
      // A new gesture: a pause, or (after a step has finished) a push stronger than the dying fling.
      const fresh = now - last > 160 || (held === 'stepped' && now - stepAt > 1150 && d > size * 1.4);
      last = now;
      size = d;
      const busy = isBusy();
      if (fresh && !busy) held = 'no';
      if (!inPlace(el)) {
        held = 'scrolling'; // coming back from the footer: the same gesture must not also change the collection
        return;
      }
      if (busy || held === 'stepped') {
        e.preventDefault();
        return;
      }
      if (held === 'scrolling') return;
      const dir = e.deltaY > 0 ? 1 : -1;
      if (!canGo(dir)) {
        held = 'scrolling'; // first / last: the page scrolls on
        return;
      }
      e.preventDefault();
      held = 'stepped';
      stepAt = now;
      go(dir);
    };

    /* Touch: a vertical swipe; horizontal and pinch gestures are left alone. */
    let t: { x: number; y: number; mine: boolean | null; done: boolean } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      t = e.touches.length === 1 && inPlace(el) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, mine: null, done: false } : null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!t || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - t.x;
      const dy = e.touches[0].clientY - t.y;
      const dir = dy < 0 ? 1 : -1;
      if (t.mine === null) {
        if (Math.hypot(dx, dy) < 6) return;
        t.mine = Math.abs(dy) > Math.abs(dx) && (isBusy() || canGo(dir));
      }
      if (!t.mine) return;
      if (e.cancelable) e.preventDefault();
      if (!t.done && Math.abs(dy) > 44 && !isBusy() && canGo(dir)) {
        t.done = true;
        go(dir);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const dir = e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' ? -1 : 0;
      if (!dir || !inPlace(el)) return;
      const target = e.target as HTMLElement;
      if (target.closest?.('input, textarea, select, dialog, [contenteditable]') || document.querySelector('dialog[open], .mobile-menu[data-open]')) return;
      if (!isBusy() && !canGo(dir)) return;
      e.preventDefault();
      if (!isBusy()) go(dir);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [root, enabled, isBusy, canGo, go]);

  return <div className="cine__slides">{children}</div>;
}
