'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ProductGrid from './ProductGrid';
import type { CardProduct } from './ProductCard';
import { CATEGORIES, getDict, type Locale } from '@/i18n';
import { announceCategory, CATEGORY_EVENT } from '@/lib/category-sync';

type Card = CardProduct & { collection: string | null };
type Mode = 'category' | 'collection';
type Sort = 'featured' | 'az' | 'za';
type Tile = { key: string | null; label: string; card: Card | undefined };

/**
 * The tile picture: a piece on the shared studio wall and beige floor first (some
 * "studio" photos are outdoor shots), never a piece another tile already shows.
 */
const pick = (cards: Card[], taken: Set<string> = new Set()) => {
  const free = cards.filter((c) => c.image && !taken.has(c.slug));
  return free.find((c) => c.imageStyle !== 'photo') ?? free[0] ?? cards.find((c) => c.image);
};

/** The studio picture of a product, drawn the same way as on its product card. */
function Thumb({ card }: { card: Card | undefined }) {
  const cutout = card?.imageStyle !== 'photo';
  const whiteBg = !!card?.image && cutout && /\.jpe?g$/i.test(card.image);
  return (
    <span className="product-image cat-nav__img" aria-hidden="true">
      <span className={`studio-image${cutout ? ' studio-image--cutout' : ''}${whiteBg ? ' studio-image--white' : ''}`}>
        {card?.image && <Image src={card.image} alt="" fill sizes="170px" />}
        {whiteBg && card?.cutoutImage && <Image src={card.cutoutImage} alt="" fill sizes="170px" className="studio-image__cut" />}
      </span>
    </span>
  );
}

/**
 * The products page: a compact heading, one row of picture tiles (by furniture
 * type or by collection), a single toolbar, then the grid. Filters live in the URL.
 */
export default function ProductCatalog({
  products,
  collections,
  locale,
}: {
  products: Card[];
  collections: { slug: string; name: string }[];
  locale: Locale;
}) {
  const d = getDict(locale);
  const dict = d.products;
  const [mode, setMode] = useState<Mode>('category');
  const [category, setCategory] = useState<string | null>(null);
  const [collection, setCollection] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('featured');
  const [view, setView] = useState<'studio' | 'room'>('studio');
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ prev: false, next: false });

  useEffect(() => {
    const read = () => {
      const sp = new URLSearchParams(window.location.search);
      const col = sp.get('collection');
      const cat = sp.get('category');
      const by = sp.get('by');
      setCategory(cat);
      setCollection(col);
      setMode(by === 'collection' || (by !== 'category' && col && !cat) ? 'collection' : 'category');
      const s = sp.get('sort');
      setSort(s === 'az' || s === 'za' ? s : 'featured');
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);

  const update = (next: { category?: string | null; collection?: string | null; by?: Mode | null; sort?: Sort | null }) => {
    const url = new URL(window.location.href);
    for (const [k, v] of Object.entries(next)) {
      if (v && !(k === 'by' && v === 'category') && !(k === 'sort' && v === 'featured')) url.searchParams.set(k, v);
      else url.searchParams.delete(k);
    }
    window.history.replaceState(window.history.state, '', url);
    if ('category' in next) setCategory(next.category ?? null);
    if ('collection' in next) setCollection(next.collection ?? null);
    if (next.by) setMode(next.by);
    if (next.sort) setSort(next.sort);
  };

  const usedCategories = useMemo(() => CATEGORIES.filter((c) => products.some((p) => p.category === c.slug)), [products]);
  const usedCollections = useMemo(() => collections.filter((c) => products.some((p) => p.collection === c.slug)), [collections, products]);

  const tiles: Tile[] = useMemo(() => {
    const groups =
      mode === 'category'
        ? usedCategories.map((c) => ({ key: c.slug as string, label: c[locale] as string, cards: products.filter((p) => p.category === c.slug) }))
        : usedCollections.map((c) => ({ key: c.slug, label: c.name, cards: products.filter((p) => p.collection === c.slug) }));
    const taken = new Set<string>();
    const out: Tile[] = groups.map((g) => {
      const card = pick(g.cards, taken);
      if (card) taken.add(card.slug);
      return { key: g.key, label: g.label, card };
    });
    return [{ key: null, label: mode === 'category' ? dict.all : dict.allCollections, card: pick(products, taken) }, ...out];
  }, [mode, products, usedCategories, usedCollections, dict, locale]);

  const active = mode === 'category' ? category : collection;
  const choose = (key: string | null) => {
    if (mode === 'category') {
      update({ category: key });
      announceCategory(key, 'catalog');
    } else update({ collection: key });
  };

  // The showcase above picked a group: show the same one here (no scroll, no echo back).
  useEffect(() => {
    const onPick = (e: CustomEvent<{ slug: string | null; from: 'showcase' | 'catalog' }>) => {
      if (e.detail.from === 'showcase') setCategory(e.detail.slug);
    };
    window.addEventListener(CATEGORY_EVENT, onPick);
    return () => window.removeEventListener(CATEGORY_EVENT, onPick);
  }, []);

  let list = products.filter((p) => (!category || p.category === category) && (!collection || p.collection === collection));
  if (sort !== 'featured') {
    const coll = new Intl.Collator(locale);
    list = [...list].sort((a, b) => coll.compare(a.title, b.title) * (sort === 'az' ? 1 : -1));
  }

  // Arrows only when the row actually overflows.
  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ prev: el.scrollLeft > 2, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
  }, []);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener('scroll', measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, [measure, mode]);
  const nudge = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <>
      <header className="cat-head">
        <div>
          <nav className="cat-head__crumbs" aria-label="Breadcrumb">
            <a href={`/${locale}`}>{d.nav.home}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{dict.title}</span>
          </nav>
          <h1 className="cat-head__title">{dict.title}</h1>
        </div>
        <div className="cat-tabs" role="group" aria-label={dict.browse}>
          <button type="button" aria-pressed={mode === 'category'} onClick={() => mode !== 'category' && update({ by: 'category', category: null, collection: null })}>
            {dict.tabCategory}
          </button>
          <button type="button" aria-pressed={mode === 'collection'} onClick={() => mode !== 'collection' && update({ by: 'collection', category: null, collection: null })}>
            {dict.tabCollection}
          </button>
        </div>
      </header>

      <div className="cat-nav">
        <div className="cat-nav__track" ref={track} key={mode} role="group" aria-label={mode === 'category' ? dict.byCategory : dict.byCollection}>
          {tiles.map((t) => (
            <button key={t.key ?? 'all'} type="button" className="cat-nav__item" aria-pressed={active === t.key} onClick={() => choose(t.key)}>
              <Thumb card={t.card} />
              <span className="cat-nav__label">{t.label}</span>
            </button>
          ))}
        </div>
        {edges.prev && (
          <button type="button" className="cat-nav__arrow cat-nav__arrow--prev" aria-label={dict.scrollPrev} onClick={() => nudge(-1)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
        )}
        {edges.next && (
          <button type="button" className="cat-nav__arrow cat-nav__arrow--next" aria-label={dict.scrollNext} onClick={() => nudge(1)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        )}
      </div>

      <div className="cat-bar">
        <div className="cat-bar__left">
          <p className="cat-bar__count" aria-live="polite">{dict.count(list.length)}</p>
          {mode === 'category' ? (
            <label className="cat-select">
              <span className="visually-hidden">{dict.byCollection}</span>
              <select value={collection ?? ''} onChange={(e) => update({ collection: e.target.value || null })}>
                <option value="">{dict.allCollections}</option>
                {usedCollections.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="cat-select">
              <span className="visually-hidden">{dict.byCategory}</span>
              <select value={category ?? ''} onChange={(e) => update({ category: e.target.value || null })}>
                <option value="">{dict.allTypes}</option>
                {usedCategories.map((c) => (
                  <option key={c.slug} value={c.slug}>{c[locale]}</option>
                ))}
              </select>
            </label>
          )}
          <label className="cat-select">
            <span className="cat-select__k">{dict.sort}:</span>
            <select value={sort} onChange={(e) => update({ sort: e.target.value as Sort })}>
              <option value="featured">{dict.sortFeatured}</option>
              <option value="az">{dict.sortAz}</option>
              <option value="za">{dict.sortZa}</option>
            </select>
          </label>
        </div>
        <div className="cat-view" role="group" aria-label={dict.view}>
          <button type="button" aria-pressed={view === 'studio'} onClick={() => setView('studio')}>
            {dict.viewStudio}
          </button>
          <span aria-hidden="true">/</span>
          <button type="button" aria-pressed={view === 'room'} onClick={() => setView('room')}>
            {dict.viewRoom}
          </button>
        </div>
      </div>

      {list.length ? (
        <ProductGrid key={`${category}-${collection}-${sort}`} cards={list} locale={locale} className="catalog__grid" view={view} />
      ) : (
        <p className="catalog__empty cat-pad">{dict.empty}</p>
      )}

      <p className="cat-about cat-pad">{dict.about}</p>
    </>
  );
}
