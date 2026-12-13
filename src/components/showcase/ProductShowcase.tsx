'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, getDict, type Locale } from '@/i18n';
import { announceCategory, CATEGORY_EVENT } from '@/lib/category-sync';
import type { ShowcaseProduct } from '@/lib/content';
import InteractiveViewerStage from './InteractiveViewerStage';
import MaterialVariantSelector from './MaterialVariantSelector';
import ProductHorizontalCarousel from './ProductHorizontalCarousel';
import ProductInformationOverlay, { ProductTitle } from './ProductInformationOverlay';
import ProductThumbnailNavigation, { thumbPositions } from './ProductThumbnailNavigation';
import ScrollToProductGrid from './ScrollToProductGrid';
import { useShowcaseSpace } from './useShowcaseSpace';

const STORE = 'vb-showcase';
type Saved = { id?: string; variants?: Record<string, string>; thumbs?: number[]; thumbGroup?: string | null };
const load = (): Saved => {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) ?? '{}') ?? {};
  } catch {
    return {};
  }
};
const save = (s: Saved) => {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    // private mode: the showcase simply starts from the first piece next time
  }
};

function hashSlug(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
}

/** Keeps ?category= in step with the chosen group, without a history entry or a scroll. */
function replaceCategory(category: string | null) {
  const url = new URL(window.location.href);
  if (category) url.searchParams.set('category', category);
  else url.searchParams.delete('category');
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url.href);
}

export type ShowcaseView = { active: number; leaving: number[]; dir: 1 | -1; run: number };

/**
 * The full-screen showcase above the product list: one piece at a time on the page itself, the
 * next one sliding in from the side. A row of groups (All · Sofas · Chairs …) narrows it to one
 * group, in the same order as the grid. The page scrolls normally over it; nothing moves on its own.
 */
export default function ProductShowcase({ products, locale, gridId }: { products: ShowcaseProduct[]; locale: Locale; gridId: string }) {
  const dict = getDict(locale).showcase;
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const [view, setView] = useState<ShowcaseView>({ active: 0, leaving: [], dir: 1, run: 0 });
  const [variants, setVariants] = useState<Record<string, string>>({});
  const [turned, setTurned] = useState(false); // the visitor is looking at the 3D model
  const [exploring, setExploring] = useState(false); // the piece is being held
  const [startThumbs, setStartThumbs] = useState<number[] | null>(null);
  const [filter, setFilter] = useState<string | null>(null); // a category slug, or every piece
  const [stageKey, setStageKey] = useState(0);
  const scrollOnArrival = useRef(false);

  const groups = useMemo(() => CATEGORIES.filter((c) => products.some((p) => p.category === c.slug)), [products]);
  const list = useMemo(() => (filter ? products.filter((p) => p.category === filter) : products), [products, filter]);
  const n = list.length;
  const product = list[view.active];
  const variantOf = (p: ShowcaseProduct) => variants[p.slug] ?? p.defaultVariant;
  const hrefOf = (p: ShowcaseProduct) => {
    const v = variants[p.slug];
    return `/${locale}/products/${p.slug}${v ? `?fabric=${encodeURIComponent(v)}` : ''}`;
  };

  // On arrival: ?category= picks the group; #slug or the piece last seen (back from a product page) picks the piece.
  useLayoutEffect(() => {
    const url = new URL(window.location.href);
    const saved = load();
    const requested = url.searchParams.get('category');
    const category = groups.find((g) => g.slug === requested)?.slug ?? null;
    const hash = hashSlug(url.hash);
    const named = products.find((p) => p.slug === hash);
    // A #slug outside the requested group still opens (the group falls back to every piece);
    // the piece last seen only comes back if it belongs to the requested group.
    const initialFilter = named && category && named.category !== category ? null : category;
    const initialList = initialFilter ? products.filter((p) => p.category === initialFilter) : products;
    const target = named ?? initialList.find((p) => p.slug === saved.id);
    const active = target ? Math.max(0, initialList.indexOf(target)) : 0;
    // Coming back to the group the visitor had chosen here (?category= kept in the URL): stay on the showcase.
    const returning = !named && !!target && (saved.thumbGroup ?? null) === initialFilter;
    // A link that asks for a filtered list (footer categories) lands on the list, not on the showcase.
    scrollOnArrival.current = !named && !returning && !!(requested || url.searchParams.get('collection'));
    if (requested !== initialFilter) replaceCategory(initialFilter);
    /* eslint-disable react-hooks/set-state-in-effect -- the URL and session storage are only readable after mount */
    setFilter(initialFilter);
    setView({ active, leaving: [], dir: 1, run: 0 });
    if (saved.variants) setVariants(saved.variants);
    setStartThumbs(returning && Array.isArray(saved.thumbs) ? saved.thumbs : []);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  const slug = product?.slug;
  useEffect(() => {
    if (startThumbs !== null && slug) save({ id: slug, variants, thumbGroup: filter, thumbs: thumbPositions(root.current) });
  }, [startThumbs, slug, variants, filter]);
  useShowcaseSpace(root);
  useLayoutEffect(() => {
    const el = root.current;
    // leaving through any link: remember where the thumbnails stood
    const remember = () => {
      const thumbs = thumbPositions(el);
      if (thumbs.length) save({ ...load(), thumbs });
    };
    window.addEventListener('pagehide', remember);
    return () => {
      window.removeEventListener('pagehide', remember);
      remember();
    };
  }, []);

  useEffect(() => {
    if (!scrollOnArrival.current) return;
    const id = window.setTimeout(() => {
      if (scrollOnArrival.current && window.scrollY < 10) document.getElementById(gridId)?.scrollIntoView({ behavior: 'instant' });
      scrollOnArrival.current = false;
    }, 80);
    return () => window.clearTimeout(id);
  }, [gridId]);

  // A new group starts on its first piece, straight away (no slide across groups).
  const changeGroup = (category: string | null) => {
    scrollOnArrival.current = false;
    replaceCategory(category);
    announceCategory(category, 'showcase');
    setFilter(category);
    setStartThumbs([]);
    setTurned(false);
    setExploring(false);
    setView((v) => ({ active: 0, leaving: [], dir: 1, run: v.run + 1 }));
    setStageKey((k) => k + 1); // drop any slide or drag left from the previous group
  };

  // The list below the showcase picked a group: follow it (no scroll, no echo back).
  const filterNow = useRef(filter);
  useEffect(() => {
    filterNow.current = filter;
  }, [filter]);
  useEffect(() => {
    const onPick = (e: CustomEvent<{ slug: string | null; from: 'showcase' | 'catalog' }>) => {
      const { slug, from } = e.detail;
      if (from !== 'catalog' || slug === filterNow.current) return;
      if (slug && !products.some((p) => p.category === slug)) return;
      scrollOnArrival.current = false;
      setFilter(slug);
      setStartThumbs([]);
      setTurned(false);
      setExploring(false);
      setView((v) => ({ active: 0, leaving: [], dir: 1, run: v.run + 1 }));
      setStageKey((k) => k + 1);
    };
    window.addEventListener(CATEGORY_EVENT, onPick);
    return () => window.removeEventListener(CATEGORY_EVENT, onPick);
  }, [products]);

  useEffect(() => {
    const onHash = () => {
      const id = hashSlug(window.location.hash);
      const i = list.findIndex((p) => p.slug === id);
      if (i < 0) {
        const all = products.findIndex((p) => p.slug === id);
        if (all < 0) return;
        // a piece outside the group: back to every piece, on that one
        replaceCategory(null);
        announceCategory(null, 'showcase');
        setFilter(null);
        setStartThumbs([]);
        setTurned(false);
        setExploring(false);
        setStageKey((k) => k + 1);
        setView((v) => ({ active: all, leaving: [], dir: 1, run: v.run + 1 }));
        return;
      }
      if (i === view.active) return;
      setTurned(false);
      setExploring(false);
      setStageKey((k) => k + 1);
      setView((v) => ({ active: i, leaving: [v.active], dir: i > v.active ? 1 : -1, run: v.run + 1 }));
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [list, products, view.active]);

  const go = (index: number, dir?: 1 | -1) => {
    if (n < 2 || view.leaving.length || exploring) return;
    setTurned(false);
    setView((v) => {
      const next = (index + n) % n;
      if (next === v.active || v.leaving.length) return v; // one change at a time
      return { active: next, leaving: [v.active], dir: dir ?? (next > v.active ? 1 : -1), run: v.run + 1 };
    });
  };
  const step = (dir: 1 | -1) => go(view.active + dir, dir);
  const gone = (i: number) => setView((v) => ({ ...v, leaving: v.leaving.filter((x) => x !== i) }));

  // Only the neighbours' pictures (in this group) are fetched ahead, once the page is idle.
  useEffect(() => {
    if (n < 2) return;
    const ahead = [1, -1].map((d) => list[(view.active + d + n) % n]?.picture?.src).filter((s): s is string => !!s);
    const id = window.setTimeout(() => {
      for (const src of ahead) new window.Image().src = src;
    }, 400);
    return () => window.clearTimeout(id);
  }, [list, view.active, n]);

  if (!product) return null;

  const open = (e?: React.MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) return;
    e?.preventDefault();
    save({ id: product.slug, variants, thumbGroup: filter, thumbs: thumbPositions(root.current) });
    const href = hrefOf(product);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      router.push(href);
      return;
    }
    // a short fade out here, the product page's own fade in there
    root.current?.setAttribute('data-leaving', '');
    window.setTimeout(() => router.push(href), 320);
  };
  const prefetch = () => router.prefetch(hrefOf(product));

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if ((e.target as HTMLElement).closest('model-viewer, select, input')) return; // their own arrow keys
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
  };

  const arrow = (dir: 1 | -1) => (
    <button type="button" className="sc-arrow" aria-label={dir < 0 ? dict.prev : dict.next} onClick={() => step(dir)}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
        <path d={dir < 0 ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6'} />
      </svg>
    </button>
  );

  const previous = view.leaving.length ? list[view.leaving[view.leaving.length - 1]] : null;
  const chosen = variantOf(product);

  return (
    <section ref={root} className="showcase" data-dark="" aria-roledescription="carousel" aria-label={dict.label} onKeyDown={onKeyDown} data-turned={turned || undefined} data-explore={exploring || undefined}>
      <p className="visually-hidden" aria-live="polite">
        {dict.position(view.active + 1, n, product.title)}
      </p>

      <ProductTitle product={product} previous={previous} dir={view.dir} run={view.run} href={hrefOf(product)} onOpen={open} />

      <nav className="showcase__filter" aria-label={dict.filterLabel} inert={turned || exploring}>
        <button type="button" aria-pressed={filter === null} onClick={() => filter !== null && changeGroup(null)}>
          {dict.all}
        </button>
        {groups.map((g) => (
          <button key={g.slug} type="button" aria-pressed={filter === g.slug} onClick={() => filter !== g.slug && changeGroup(g.slug)}>
            {g[locale]}
          </button>
        ))}
      </nav>

      <Link className="showcase__contact" href={`/${locale}/quote?product=${product.slug}`} aria-label={dict.contact.replace('{name}', product.title)} title={dict.contact.replace('{name}', product.title)}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 6h17v12h-17zM3.5 6.5l8.5 7 8.5-7" />
        </svg>
      </Link>

      <ProductHorizontalCarousel
        key={stageKey}
        products={list}
        view={view}
        variantOf={variantOf}
        hrefOf={hrefOf}
        turned={turned}
        exploring={exploring}
        onExplore={setExploring}
        onStep={step}
        onGone={gone}
        onOpen={open}
        onIntent={prefetch}
        viewer={
          product.model && (
            <InteractiveViewerStage
              key={product.slug}
              product={product}
              locale={locale}
              variant={chosen}
              settled={view.leaving.length === 0}
              turned={turned}
              onTurned={setTurned}
              onOpen={() => open()}
            />
          )
        }
      />

      <div className="showcase__variants">
        {product.variants.length > 1 && (
          <MaterialVariantSelector
            key={product.slug}
            product={product}
            active={chosen}
            label={dict.variants}
            onChoose={(key) => {
              setTurned(false);
              setVariants((v) => ({ ...v, [product.slug]: key }));
            }}
          />
        )}
      </div>

      <ProductInformationOverlay product={product} previous={previous} href={hrefOf(product)} onOpen={open} onIntent={prefetch} dict={dict}>
        <div className="sc-arrows">
          {arrow(-1)}
          {arrow(1)}
        </div>
      </ProductInformationOverlay>

      <div className="showcase__nav">
        {startThumbs !== null && (
          <ProductThumbnailNavigation key={filter ?? 'all'} products={list} active={view.active} start={startThumbs} onChoose={(i) => go(i)} dict={dict} />
        )}
      </div>

      <div className="showcase__foot">
        <ScrollToProductGrid target={gridId} label={dict.scroll} hint={dict.scrollHint} />
        <p className="showcase__index" aria-hidden="true">
          <span>{String(view.active + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')}
        </p>
      </div>

      <p className="showcase__hint" data-side="left" aria-hidden="true">
        {dict.hold}
      </p>
      <p className="showcase__hint" data-side="right" aria-hidden="true">
        {dict.release}
      </p>
    </section>
  );
}
