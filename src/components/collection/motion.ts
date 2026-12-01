import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { Flip } from 'gsap/Flip';

gsap.registerPlugin(CustomEase, Flip);

/** cubic-bezier(0.65, 0, 0.35, 1): slow in, slow out, no overshoot. */
export const EASE = CustomEase.create('vb-cine', '0.65,0,0.35,1');
export const EASE_OUT = 'power2.out';

/** Vertical slider (seconds). */
export const SLIDE = { move: 1, title: 0.8, titleDelay: 0.25, button: 0.45, buttonDelay: 0.65 };

/** Overview → detail, about 1.4 s in all: when each part starts, and how long it takes. */
export const OPEN = { title: 1, text: 0.65, cards: 0.6, cardTime: 0.5, stagger: 0.12, controls: 1 };

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Reduced motion, data saver or a slow connection: the still photograph stays, the film only plays on request. */
export function prefersStill() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return prefersReducedMotion() || !!c?.saveData || /(^|-)(2g|3g)$/.test(c?.effectiveType ?? '');
}

export { gsap, Flip };
