'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';

type Slide = {
  slug: string;
  href: string;
  name: string;
  image: string | null;
  focus: string;
  alt: string;
};

type Props = {
  slides: Slide[];
  eyebrow: string;
  labels: { prev: string; next: string; show: string };
};

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const AUTOPLAY_MS = 5000;
const VISIBLE_RATIO = 0.6;

function documentAllowsPlayback() {
  return !document.hidden && !window.matchMedia(REDUCED_MOTION).matches;
}

function subscribeToPlaybackChanges(notify: () => void) {
  const motion = window.matchMedia(REDUCED_MOTION);
  motion.addEventListener('change', notify);
  document.addEventListener('visibilitychange', notify);
  return () => {
    motion.removeEventListener('change', notify);
    document.removeEventListener('visibilitychange', notify);
  };
}

const serverAllowsPlayback = () => false;

/**
 * Home, screen 2: one full-screen photograph per collection (Karimoku Case pace).
 * Autoplay every 5 s with a 1.8 s crossfade; pauses on hover, keyboard focus, hidden tab, off-screen
 * and reduced motion. While it fills the screen the header slides away (html[data-hc-active]).
 */
export default function HomeCollections(props: Props) {
  return props.slides.length > 0 ? <CollectionCarousel {...props} /> : null;
}

function CollectionCarousel({ slides, eyebrow, labels }: Props) {
  const [{ index, changed }, setSlide] = useState({ index: 0, changed: false });
  const count = slides.length;
  const active = index < count ? index : 0;
  const slide = slides[active];
  const region = useRef<HTMLElement>(null);
  const restoreLinkFocus = useRef(false);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressTap = useRef(false);

  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const allowed = useSyncExternalStore(subscribeToPlaybackChanges, documentAllowsPlayback, serverAllowsPlayback);
  const autoplay = count > 1 && inView && allowed && !hovered && !focused;

  useEffect(() => {
    const section = region.current;
    if (!section) return;
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        const visible = entry.isIntersecting && entry.intersectionRatio >= VISIBLE_RATIO;
        setInView(visible);
        if (visible) {
          root.dataset.hcActive = '';
          setHovered(window.matchMedia('(any-hover: hover)').matches && section.matches(':hover'));
          setFocused(!!section.querySelector(':focus-visible'));
        } else {
          delete root.dataset.hcActive;
        }
      },
      { threshold: VISIBLE_RATIO },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      delete root.dataset.hcActive;
    };
  }, []);

  useLayoutEffect(() => {
    if (restoreLinkFocus.current) {
      region.current?.querySelector<HTMLAnchorElement>('.hc__slide[tabindex="0"]')?.focus({ preventScroll: true });
      restoreLinkFocus.current = false;
    }
  }, [active]);

  const move = useCallback(
    (step: number) => {
      if (count < 2) return;
      restoreLinkFocus.current = !!region.current?.querySelector('.hc__slide:focus');
      setSlide((previous) => ({
        index: ((previous.index < count ? previous.index : 0) + step + count) % count,
        changed: true,
      }));
    },
    [count],
  );

  // A new timer for every slide, so an arrow click or a swipe restarts the 5 s.
  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(() => {
      if (documentAllowsPlayback()) move(1);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [active, autoplay, move]);

  function beginSwipe(event: PointerEvent<HTMLAnchorElement>) {
    if (!event.isPrimary) return;
    suppressTap.current = false;
    if (event.pointerType === 'mouse' || slides.length < 2) return;
    start.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function endSwipe(event: PointerEvent<HTMLAnchorElement>) {
    const origin = start.current;
    if (!origin || origin.id !== event.pointerId) return;
    start.current = null;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
    suppressTap.current = true;
    move(dx < 0 ? 1 : -1);
  }

  if (!slide) return null;

  return (
    <section
      ref={region}
      className="hc"
      aria-roledescription="carousel"
      aria-label={eyebrow}
      tabIndex={-1}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      // Only keyboard focus pauses; a mouse click on an arrow must not stop the slideshow.
      onFocusCapture={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlurCapture={(event) => {
        const next = event.relatedTarget;
        setFocused(next instanceof Element && event.currentTarget.contains(next) && next.matches(':focus-visible'));
      }}
      onKeyDown={(event) => {
        if (slides.length < 2 || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        move(event.key === 'ArrowRight' ? 1 : -1);
      }}
    >
      {slides.map((item, i) => (
        <Link
          key={item.slug}
          className="hc__slide"
          href={item.href}
          aria-label={`${labels.show} ${item.name}`}
          aria-hidden={i !== active}
          tabIndex={i === active ? 0 : -1}
          draggable={false}
          onPointerDown={beginSwipe}
          onPointerUp={endSwipe}
          onPointerCancel={() => {
            start.current = null;
          }}
          onClick={(event) => {
            if (event.detail > 0 && suppressTap.current) event.preventDefault();
          }}
        >
          {item.image && (
            <Image
              src={item.image}
              alt={item.alt}
              fill
              sizes="100vw"
              quality={90}
              loading={i === 0 ? 'eager' : 'lazy'}
              draggable={false}
              style={{ objectFit: 'cover', objectPosition: item.focus }}
            />
          )}
        </Link>
      ))}

      <div className="hc__caption" aria-live={autoplay ? 'off' : 'polite'} aria-atomic="true">
        <div key={active} className={changed ? 'hc__caption--enter' : undefined}>
          <div className="hc__clip">
            <span className="hc__line hc__eyebrow">{`${eyebrow.toUpperCase()} ${String(active + 1).padStart(2, '0')}`}</span>
          </div>
          <div className="hc__clip">
            <span className="hc__line hc__name">{slide.name.toUpperCase()}</span>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="hc__controls">
          {([-1, 1] as const).map((step) => (
            <button key={step} type="button" aria-label={step < 0 ? labels.prev : labels.next} onClick={() => move(step)}>
              <svg width="28" height="18" viewBox="0 0 28 18" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                <path d={step < 0 ? 'M26 9H2m7-7L2 9l7 7' : 'M2 9h24m-7-7 7 7-7 7'} />
              </svg>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
