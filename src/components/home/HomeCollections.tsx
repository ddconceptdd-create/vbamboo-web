'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';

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

/**
 * Home, screen 2: one full-screen photograph per collection (Karimoku Case style).
 * Caption bottom left rises in on change, thin arrows bottom right; the photo links to the collection.
 * Only a crossfade and the caption rise; no autoplay.
 */
export default function HomeCollections({ slides, eyebrow, labels }: Props) {
  const [{ index, changed }, setSlide] = useState({ index: 0, changed: false });
  const active = index < slides.length ? index : 0;
  const slide = slides[active];
  const region = useRef<HTMLElement>(null);
  const restoreLinkFocus = useRef(false);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressTap = useRef(false);

  useLayoutEffect(() => {
    if (restoreLinkFocus.current) {
      region.current?.querySelector<HTMLAnchorElement>('.hc__slide[tabindex="0"]')?.focus({ preventScroll: true });
      restoreLinkFocus.current = false;
    }
  }, [active]);

  function move(step: number) {
    const count = slides.length;
    if (count < 2) return;
    restoreLinkFocus.current = !!region.current?.querySelector('.hc__slide:focus');
    setSlide((previous) => ({
      index: ((previous.index < count ? previous.index : 0) + step + count) % count,
      changed: true,
    }));
  }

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
              priority={false}
              loading="lazy"
              draggable={false}
              style={{ objectFit: 'cover', objectPosition: item.focus }}
            />
          )}
        </Link>
      ))}

      <div className="hc__caption" aria-live="polite" aria-atomic="true">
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
