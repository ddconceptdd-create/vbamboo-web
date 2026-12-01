'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import BackgroundProductVideo from './BackgroundProductVideo';
import CollectionDetailView from './CollectionDetailView';
import CollectionHero from './CollectionHero';
import CollectionProgressIndicator from './CollectionProgressIndicator';
import VerticalCollectionSlider from './VerticalCollectionSlider';
import { EASE, EASE_OUT, Flip, gsap, OPEN, prefersReducedMotion, prefersStill, SLIDE } from './motion';
import type { ExperienceCollection, ExperienceLabels, VideoPlaybackState, ViewMode } from './types';

const PARAM = 'collection';
const STORE = 'vb-collections';

type Saved = { slug?: string; scroll?: Record<string, number> };
const load = (): Saved => {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) ?? '{}') as Saved;
  } catch {
    return {};
  }
};
const save = (patch: Saved) => {
  try {
    const s = load();
    sessionStorage.setItem(STORE, JSON.stringify({ ...s, ...patch, scroll: { ...s.scroll, ...patch.scroll } }));
  } catch {
    /* storage blocked: the page simply opens on the first collection */
  }
};
const slugInUrl = () => new URLSearchParams(window.location.search).get(PARAM);

/** Follows the address (browser Back/Forward, the menu, the language switch). */
function UrlSync({ onSlug }: { onSlug: (slug: string | null) => void }) {
  const slug = useSearchParams().get(PARAM);
  useEffect(() => onSlug(slug), [slug, onSlug]);
  return null;
}

/**
 * The Collections page: a digital exhibition in two modes.
 *
 *   overview  one collection per screen, changed vertically
 *   detail    the collection's film behind, its story at left, its pieces at right
 *
 * The two are one continuous scene: the title is the same element, carried by
 * GSAP Flip, and closing plays the opening backwards. The address holds the open
 * collection (?collection=slug), so Back, reload and shared links work.
 */
export default function CollectionExperience({ collections, labels }: { collections: ExperienceCollection[]; labels: ExperienceLabels }) {
  const n = collections.length;
  const root = useRef<HTMLElement>(null);

  const [activeCollection, setActive] = useState(0);
  const [viewMode, setMode] = useState<ViewMode>('overview');
  const [mounted, setMounted] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [primed, setPrimed] = useState<number | null>(null);
  const [still, setStill] = useState(false);
  const [filmPaused, setFilmPaused] = useState(false);
  const [videoPlaybackState, setVideo] = useState<VideoPlaybackState>('idle');
  /** Where each gallery was left; read when its detail view opens. */
  const [galleryPosition, setGalleryPosition] = useState(0);

  // What the animations and listeners read, always current.
  const live = useRef({ active: 0, mode: 'overview' as ViewMode, busy: true, wanted: null as string | null, unmounted: false });
  const transitionProgress = useRef({ p: 0 });
  const flip = useRef<Flip.FlipState | null>(null);
  const instant = useRef(false);
  const running = useRef<gsap.core.Timeline | null>(null);
  const intro = useRef<gsap.core.Timeline | null>(null);

  const changeMode = useCallback((m: ViewMode) => {
    live.current.mode = m;
    setMode(m);
  }, []);
  const changeActive = useCallback((i: number) => {
    live.current.active = i;
    setActive(i);
  }, []);
  const mount = useCallback((...list: number[]) => {
    setMounted((s) => (list.every((i) => s.has(i)) ? s : new Set([...s, ...list])));
  }, []);
  const part = useCallback((i: number, sel = '') => root.current?.querySelector<HTMLElement>(`[data-slide="${i}"] ${sel}`.trim()) ?? null, []);
  const setProgress = useCallback((p: number) => {
    transitionProgress.current.p = p;
    root.current?.style.setProperty('--t', p.toFixed(4));
  }, []);

  /* ---------------------------------------------------- vertical slider */

  /** The photograph of a collection further away may not be in the page yet. */
  const ready = useCallback(
    (i: number) =>
      new Promise<void>((done) => {
        mount(i);
        const t0 = performance.now();
        const look = () => {
          const img = part(i, '.cine-slide__media img') as HTMLImageElement | null;
          if (img?.complete || !collections[i].image || performance.now() - t0 > 1500) done();
          else requestAnimationFrame(look);
        };
        look();
      }),
    [collections, mount, part],
  );

  // Set further down; animations call it when they end, to catch up with the address.
  const settle = useRef<() => void>(() => undefined);

  const goTo = useCallback(
    async (to: number) => {
      const s = live.current;
      const from = s.active;
      if (s.busy || s.mode !== 'overview' || to === from || to < 0 || to >= n) return;
      s.busy = true;
      intro.current?.progress(1);
      setPrimed(null);
      await ready(to);
      const a = part(from);
      const b = part(to);
      if (s.unmounted || !a || !b) return;
      const dir = to > from ? 1 : -1;
      const bits = [a, b, part(from, '[data-title-line]'), part(to, '[data-title-line]'), part(from, '[data-cta]'), part(to, '[data-cta]')];
      const done = () => {
        gsap.set(bits, { clearProps: 'transform,opacity,visibility' });
        s.busy = false;
        settle.current();
      };
      save({ slug: collections[to].slug });
      if (prefersReducedMotion()) {
        changeActive(to);
        done();
        return;
      }
      gsap.set([a, b], { visibility: 'visible' });
      running.current = gsap
        .timeline({ defaults: { ease: EASE }, onComplete: done })
        .fromTo(a, { yPercent: 0 }, { yPercent: -100 * dir, duration: SLIDE.move }, 0)
        .fromTo(b, { yPercent: 100 * dir }, { yPercent: 0, duration: SLIDE.move }, 0)
        .fromTo(bits[2], { yPercent: 0 }, { yPercent: 115 * dir, duration: SLIDE.move * 0.7 }, 0)
        .fromTo(bits[3], { yPercent: 115 * dir }, { yPercent: 0, duration: SLIDE.title }, SLIDE.titleDelay)
        .to(bits[4], { autoAlpha: 0, duration: 0.25 }, 0)
        .fromTo(bits[5], { autoAlpha: 0, y: 12 * dir }, { autoAlpha: 1, y: 0, duration: SLIDE.button, ease: EASE_OUT }, SLIDE.buttonDelay);
      changeActive(to);
    },
    [changeActive, collections, n, part, ready],
  );

  const isBusy = useCallback(() => live.current.busy, []);
  const canGo = useCallback((dir: 1 | -1) => live.current.active + dir >= 0 && live.current.active + dir < n, [n]);
  const goBy = useCallback((dir: 1 | -1) => void goTo(live.current.active + dir), [goTo]);

  // Neighbours are fetched once the current photograph has had a head start.
  useEffect(() => {
    const t = window.setTimeout(() => mount(...[activeCollection + 1, activeCollection - 1].filter((i) => i >= 0 && i < n)), 600);
    return () => window.clearTimeout(t);
  }, [activeCollection, mount, n]);

  /* ------------------------------------------------- overview ⇄ detail */

  const startOpen = useCallback(() => {
    const s = live.current;
    const title = part(s.active, '[data-title]');
    if (!title) return;
    s.busy = true;
    intro.current?.progress(1);
    const calm = prefersStill();
    setStill(calm);
    setFilmPaused(calm);
    setVideo('idle');
    setGalleryPosition(load().scroll?.[collections[s.active].slug] ?? 0);
    flip.current = Flip.getState(title);
    changeMode('opening');
  }, [changeMode, collections, part]);

  const startClose = useCallback(() => {
    const s = live.current;
    const title = part(s.active, '[data-title]');
    if (!title) return;
    s.busy = true;
    setPrimed(null);
    flip.current = Flip.getState(title);
    changeMode('closing');
  }, [changeMode, part]);

  /** Bring the scene in line with the address, when nothing is moving. */
  const follow = useCallback(() => {
    const s = live.current;
    if (s.busy) return;
    const i = s.wanted ? collections.findIndex((c) => c.slug === s.wanted) : -1;
    if (s.mode === 'detail' && i !== s.active) {
      startClose(); // and, if another collection is wanted, settle() opens it afterwards
    } else if (s.mode === 'overview' && i === s.active) {
      startOpen();
    } else if (s.mode === 'overview' && i >= 0) {
      s.busy = true;
      mount(i);
      changeActive(i);
      requestAnimationFrame(startOpen);
    }
  }, [changeActive, collections, mount, startClose, startOpen]);

  useEffect(() => {
    settle.current = follow;
  }, [follow]);

  const onSlug = useCallback(
    (slug: string | null) => {
      live.current.wanted = slug;
      follow();
    },
    [follow],
  );

  const open = useCallback(() => {
    const s = live.current;
    if (s.busy || s.mode !== 'overview') return;
    const { slug } = collections[s.active];
    s.wanted = slug;
    const url = new URL(window.location.href);
    url.searchParams.set(PARAM, slug);
    // vbDetail: this entry was opened from the overview, so the view's Back button can use history.back().
    window.history.pushState({ vbDetail: true }, '', url.pathname + url.search);
    save({ slug });
    startOpen();
  }, [collections, startOpen]);

  const close = useCallback(() => {
    const s = live.current;
    if ((s.mode !== 'detail' && s.mode !== 'opening') || s.wanted === null) return;
    s.wanted = null;
    if ((window.history.state as { vbDetail?: boolean } | null)?.vbDetail) window.history.back();
    else {
      const url = new URL(window.location.href);
      url.searchParams.delete(PARAM);
      window.history.replaceState(null, '', url.pathname + url.search);
    }
    follow();
  }, [follow]);

  /* The transitions themselves, once React has put the title in its new place. */
  useLayoutEffect(() => {
    const el = root.current;
    const s = live.current;
    if (!el || viewMode === 'overview') return;
    const i = s.active;
    const title = part(i, '[data-title]');
    const cta = part(i, '[data-cta]');
    const q = (sel: string) => [...el.querySelectorAll<HTMLElement>(sel)];

    if (viewMode === 'detail') {
      // Opened straight from the address: no transition.
      if (instant.current) {
        instant.current = false;
        gsap.set(cta, { autoAlpha: 0 });
        setProgress(1);
      }
      return;
    }

    const opening = viewMode === 'opening';
    const cards = q('[data-card]');
    const panel = q('[data-panel]');
    const controls = q('[data-controls]');
    const p = transitionProgress.current;
    const end = () => {
      gsap.set(title, { clearProps: 'all' });
      setProgress(opening ? 1 : 0);
      if (opening) gsap.set([...panel, ...cards, ...controls], { clearProps: 'transform,opacity,visibility' });
      else gsap.set(cta, { clearProps: 'transform,opacity,visibility' });
      changeMode(opening ? 'detail' : 'overview');
      const focus = opening ? el.querySelector<HTMLElement>('[data-back]') : part(i, '.cine-cta__btn');
      focus?.focus({ preventScroll: true });
      s.busy = false;
      settle.current();
    };

    const tl = gsap.timeline({ defaults: { ease: EASE }, onComplete: end });
    running.current = tl;
    const progress = { p: opening ? 1 : 0, onUpdate: () => setProgress(p.p) };

    if (prefersReducedMotion()) {
      flip.current = null;
      tl.set(cta, { autoAlpha: opening ? 0 : 1 }, 0)
        .to(p, { ...progress, duration: 0.3 }, 0)
        .fromTo(q('[data-detail-view]'), { opacity: opening ? 0 : 1 }, { opacity: opening ? 1 : 0, duration: 0.3 }, 0);
      return;
    }

    if (opening) {
      // Only the cards that can be seen arrive one after the other.
      const view = cards.filter((c) => {
        const r = c.getBoundingClientRect();
        return r.left < window.innerWidth && r.right > 0;
      });
      tl.to(cta, { autoAlpha: 0, duration: 0.3, ease: EASE_OUT }, 0)
        .to(p, { ...progress, duration: OPEN.title }, 0.05)
        .fromTo(panel, { autoAlpha: 0, y: 15 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06, ease: EASE_OUT }, OPEN.text)
        .fromTo(view, { autoAlpha: 0, x: 90 }, { autoAlpha: 1, x: 0, duration: OPEN.cardTime, stagger: OPEN.stagger, ease: EASE_OUT }, OPEN.cards)
        .fromTo(controls, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, ease: EASE_OUT }, OPEN.controls);
    } else {
      tl.to(controls, { autoAlpha: 0, duration: 0.25, ease: EASE_OUT }, 0)
        .to(cards, { autoAlpha: 0, x: 60, duration: 0.45, ease: 'power2.in' }, 0)
        .to(panel, { autoAlpha: 0, y: 10, duration: 0.35, ease: EASE_OUT }, 0)
        .to(p, { ...progress, duration: OPEN.title }, 0.15)
        .fromTo(cta, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: SLIDE.button, ease: EASE_OUT }, 0.85);
    }
    if (flip.current && title) {
      tl.add(Flip.from(flip.current, { targets: title, duration: OPEN.title, ease: EASE, scale: true, simple: true }), opening ? 0.05 : 0.15);
      flip.current = null;
    }
  }, [viewMode, changeMode, part, setProgress]);

  /* ------------------------------------------------------- first screen */
  useLayoutEffect(() => {
    const el = root.current;
    const s = live.current;
    if (!el) return;
    s.unmounted = false;
    const index = (slug?: string | null) => (slug ? collections.findIndex((c) => c.slug === slug) : -1);
    const fromUrl = index(slugInUrl());
    const start = fromUrl >= 0 ? fromUrl : Math.max(0, index(load().slug));
    s.wanted = fromUrl >= 0 ? collections[fromUrl].slug : null;
    // The address and session storage are only known in the browser; they apply before the first paint.
    if (start) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      mount(start);
      changeActive(start);
    }
    if (fromUrl >= 0) {
      const calm = prefersStill();
      setStill(calm);
      setFilmPaused(calm);
      setGalleryPosition(load().scroll?.[collections[fromUrl].slug] ?? 0);
      instant.current = true;
      changeMode('detail');
      el.dataset.ready = '';
      s.busy = false;
      return () => {
        s.unmounted = true;
      };
    }

    // The first title rises once the opening logo screen (if any) has cleared.
    const html = document.documentElement;
    const tl = gsap.timeline({ paused: true, onComplete: () => void (intro.current = null) });
    intro.current = tl;
    if (!prefersReducedMotion()) {
      tl.fromTo(part(start, '[data-title-line]'), { yPercent: 115 }, { yPercent: 0, duration: SLIDE.title, ease: EASE, clearProps: 'transform' }, SLIDE.titleDelay).fromTo(
        part(start, '[data-cta]'),
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: SLIDE.button, ease: EASE_OUT, clearProps: 'transform,opacity,visibility' },
        SLIDE.buttonDelay,
      );
    }
    el.dataset.ready = '';
    const play = () => {
      s.busy = false;
      tl.play();
    };
    const mo = new MutationObserver(() => {
      if (html.hasAttribute('data-splash')) return;
      mo.disconnect();
      play();
    });
    if (html.hasAttribute('data-splash')) mo.observe(html, { attributes: true, attributeFilter: ['data-splash'] });
    else play();
    return () => {
      mo.disconnect();
      tl.revert();
      s.unmounted = true;
      s.busy = true;
    };
    // once, on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => void running.current?.kill(), []);

  /* Escape closes the detail view; left and right move the gallery. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { mode } = live.current;
      if (e.defaultPrevented || (mode !== 'detail' && mode !== 'opening')) return;
      if (document.querySelector('dialog[open], .mobile-menu[data-open]')) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, select')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        root.current?.querySelector<HTMLButtonElement>(`[data-step="${e.key === 'ArrowRight' ? 1 : -1}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const onPosition = useCallback(
    (left: number) => {
      const s = live.current;
      if (s.mode !== 'detail') return;
      const { slug } = collections[s.active];
      save({ slug, scroll: { [slug]: left } });
    },
    [collections],
  );

  const detail = viewMode === 'opening' || viewMode === 'detail';
  const current = collections[activeCollection];

  return (
    <section ref={root} className="cine" data-header-over data-mode={viewMode} data-detail={detail || undefined} aria-label={labels.title}>
      <h1 className="visually-hidden">{labels.title}</h1>
      <p className="visually-hidden" aria-live="polite">
        {current.name}
      </p>
      <Suspense fallback={null}>
        <UrlSync onSlug={onSlug} />
      </Suspense>

      <VerticalCollectionSlider root={root} enabled={viewMode === 'overview'} isBusy={isBusy} canGo={canGo} go={goBy}>
        {collections.map((c, i) => {
          const active = i === activeCollection;
          const inDetail = active && viewMode !== 'overview';
          return (
            <CollectionHero
              key={c.id}
              c={c}
              index={i}
              active={active}
              mounted={mounted.has(i)}
              detail={inDetail}
              seeDetail={labels.seeDetail}
              onOpen={open}
              onIntent={() => {
                if (live.current.mode === 'overview' && !live.current.busy && !prefersStill()) setPrimed(i);
              }}
              film={
                c.film && (inDetail || (active && primed === i)) ? (
                  <BackgroundProductVideo film={c.film} active={active && detail} paused={filmPaused} still={still} onState={setVideo} />
                ) : null
              }
            />
          );
        })}
      </VerticalCollectionSlider>

      <CollectionProgressIndicator names={collections.map((c) => c.name)} active={activeCollection} hidden={viewMode !== 'overview'} onGo={(i) => void goTo(i)} labels={labels} />

      {viewMode !== 'overview' && (
        <CollectionDetailView
          key={current.slug}
          c={current}
          index={activeCollection}
          total={n}
          initialScroll={galleryPosition}
          video={videoPlaybackState}
          onToggleVideo={() => setFilmPaused(videoPlaybackState === 'playing' || videoPlaybackState === 'loading')}
          onPosition={onPosition}
          onBack={close}
          labels={labels}
        />
      )}
    </section>
  );
}
