'use client';

import { useEffect, useRef } from 'react';

/**
 * Lifestyle image behaviour for one card.
 * - Marks the card ready only once the lifestyle photo has loaded, so the hover never fades to a blank frame.
 * - Touch: the first tap on the image shows the lifestyle photo, the second opens the product.
 *   (The name below always opens it directly; scrolling is untouched.)
 */
export default function CardTouch() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const card = ref.current?.closest<HTMLElement>('.product-card');
    const link = card?.querySelector<HTMLAnchorElement>('.product-image');
    const img = card?.querySelector<HTMLImageElement>('.lifestyle-image img');
    if (!card || !link || !img) return;

    const ready = () => card.setAttribute('data-ready', '');
    if (img.complete && img.naturalWidth) ready();
    else img.addEventListener('load', ready, { once: true });

    let touch = false;
    const down = (e: PointerEvent) => {
      touch = e.pointerType !== 'mouse';
    };
    const click = (e: MouseEvent) => {
      if (!touch || card.hasAttribute('data-room')) return;
      e.preventDefault();
      // Lazy photo not in yet: ask for it now and show it when it lands.
      if (img.loading === 'lazy') img.loading = 'eager';
      card.setAttribute('data-room', '');
      document.querySelectorAll('.product-card[data-room]').forEach((c) => c !== card && c.removeAttribute('data-room'));
    };
    link.addEventListener('pointerdown', down, { passive: true });
    link.addEventListener('click', click);
    return () => {
      img.removeEventListener('load', ready);
      link.removeEventListener('pointerdown', down);
      link.removeEventListener('click', click);
    };
  }, []);
  return <span ref={ref} hidden />;
}
