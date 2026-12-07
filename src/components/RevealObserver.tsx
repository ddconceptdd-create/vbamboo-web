'use client';

import { useEffect } from 'react';

/** Elements whose gold lines draw once on entry (rules.css): [data-rule], and the collection-sheet rows. */
const RULED = '[data-rule], .cs-row';

/**
 * One shared IntersectionObserver drives every [data-reveal] element on the site.
 * New elements (route changes, filtered lists) are picked up by a MutationObserver.
 */
export default function RevealObserver() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
      document.querySelectorAll(RULED).forEach((el) => el.classList.add('is-ruled'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            if (e.target.matches(RULED)) e.target.classList.add('is-ruled');
            if (e.target.hasAttribute('data-reveal')) e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    // [data-rule]: thin "bamboo node" lines (rules.css) that draw once, class is-ruled.
    const scan = () =>
      document
        .querySelectorAll(`[data-reveal]:not(.is-in), :is(${RULED}):not(.is-ruled)`)
        .forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
