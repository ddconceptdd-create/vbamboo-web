'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, getDict, type Locale } from '@/i18n';
import type { ShowcaseProduct } from '@/lib/content';
import InteractiveViewerStage from './InteractiveViewerStage';
import MaterialVariantSelector from './MaterialVariantSelector';
import ProductHorizontalCarousel from './ProductHorizontalCarousel';
import ProductInformationOverlay, { ProductTitle } from './ProductInformationOverlay';
import ProductThumbnailNavigation from './ProductThumbnailNavigation';
import ScrollToProductGrid from './ScrollToProductGrid';

const STORE = 'vb-showcase';
type Saved = { id?: string; variants?: Record<string, string>; thumbs?: number };
const load = (): Saved => {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) ?? '{}');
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

export type ShowcaseView = { active: number; leaving: number[]; dir: 1 | -1; run: number };

/**
 * The full-screen showcase above the product list: one piece at a time on the page itself, the
 * next one sliding in from the side. It reads the same products, in the same order, as the grid.
 * The page scrolls normally over it; nothing moves on its own.
 */
export default function ProductShowcase({ products, locale, gridId }: { products: ShowcaseProduct[]; locale: Locale; gridId: string }) {
  const dict = getDict(locale).showcase;
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const [view, setView] = useState<ShowcaseView>({ active: 0, leaving: [], dir: 1, run: 0 });
  const [variants, setVariants] = useState<Record<string, string>>({});
  const [turned, setTurned] = useState(false); // the visitor is looking at the 3D model
  const [startThumbs, setStartThumbs] = useState<number | null>(null);
  const thumbs = useRef(0);

  const n = products.length;
  const product = products[view.active];
  const variantOf = (p: ShowcaseProduct) => variants[p.slug] ?? p.defaultVariant;
  const hrefOf = (p: ShowcaseProduct) => {
    const v = variants[p.slug];
    return `/${locale}/products/${p.slug}${v ? `?fabric=${encodeURIComponent(v)}` : ''}`;
  };

  // Back from a product page (or after a language switch): the same piece, edition and thumbnail position.
  useLayoutEffect(() => {
    const s = load();
    const category = new URLSearchParams(window.location.search).get('category');
    const at = products.findIndex((p) => p.slug === s.id);
    const first = at < 0 && category ? products.findIndex((p) => p.category === category) : at;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- session storage is only readable after mount
    if (first > 0) setView((v) => ({ ...v, active: first }));
    if (s.variants) setVariants(s.variants);
    setStartThumbs(at >= 0 && typeof s.thumbs === 'number' ? s.thumbs : -1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  const slug = product?.slug;
  useEffect(() => {
    if (startThumbs !== null && slug) save({ id: slug, variants, thumbs: thumbs.current });
  }, [startThumbs, slug, variants]);

  // A link that asks for a filtered list (footer categories) lands on the list, not on the showcase.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (!sp.get('category') && !sp.get('collection')) return;
    const id = window.setTimeout(() => {
      if (window.scrollY < 10) document.getElementById(gridId)?.scrollIntoView({ behavior: 'instant' });
    }, 80);
    return () => window.clearTimeout(id);
  }, [gridId]);

  const go = (index: number, dir?: 1 | -1) => {
    setTurned(false);
    setView((v) => {
      const next = (index + n) % n;
      if (next === v.active) return v;
      return {
        active: next,
        leaving: [...v.leaving.filter((i) => i !== next), v.active],
        dir: dir ?? (next > v.active ? 1 : -1),
        run: v.run + 1,
      };
    });
  };
  const step = (dir: 1 | -1) => go(view.active + dir, dir);
  const gone = (i: number) => setView((v) => ({ ...v, leaving: v.leaving.filter((x) => x !== i) }));

  // Only the neighbours' pictures are fetched ahead, once the page is idle.
  useEffect(() => {
    const ahead = [1, -1].map((d) => products[(view.active + d + n) % n]?.picture?.src).filter((s): s is string => !!s);
    const id = window.setTimeout(() => {
      for (const src of ahead) new window.Image().src = src;
    }, 400);
    return () => window.clearTimeout(id);
  }, [products, view.active, n]);

  const groups = useMemo(
    () => CATEGORIES.filter((c) => products.some((p) => p.category === c.slug)).map((c) => ({ key: c.slug as string, label: c[locale] as string })),
    [products, locale],
  );

  if (!product) return null;

  const open = (e?: React.MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) return;
    e?.preventDefault();
    save({ id: product.slug, variants, thumbs: root.current?.querySelector('.sc-nav__track')?.scrollLeft ?? thumbs.current });
    const href = hrefOf(product);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      router.push(href);
      return;
    }
    // a short fade out here, the product page's own fade in there
    root.current?.setAttribute('data-leaving', '');
    window.setTimeout(() => router.push(href), 240);
  };
  const prefetch = () => router.prefetch(hrefOf(product));

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if ((e.target as HTMLElement).closest('model-viewer, select, input')) return; // their own arrow keys
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
  };

  const previous = view.leaving.length ? products[view.leaving[view.leaving.length - 1]] : null;
  const chosen = variantOf(product);

  return (
    <section ref={root} className="showcase" aria-roledescription="carousel" aria-label={dict.label} onKeyDown={onKeyDown} data-turned={turned || undefined}>
      <p className="visually-hidden" aria-live="polite">
        {dict.position(view.active + 1, n, product.title)}
      </p>

      <ProductTitle product={product} previous={previous} dir={view.dir} />

      <p className="showcase__wordmark" aria-hidden="true">
        VBAMBOO
      </p>

      <ProductHorizontalCarousel
        products={products}
        view={view}
        variantOf={variantOf}
        hrefOf={hrefOf}
        turned={turned}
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

      <ProductInformationOverlay product={product} previous={previous} href={hrefOf(product)} onOpen={open} onIntent={prefetch} dict={dict} />

      <div className="showcase__nav">
        {startThumbs !== null && (
          <ProductThumbnailNavigation
            products={products}
            active={view.active}
            start={startThumbs}
            onScroll={(x) => {
              thumbs.current = x;
              save({ ...load(), thumbs: x });
            }}
            onChoose={(i) => go(i)}
            onStep={step}
            dict={dict}
          />
        )}
      </div>

      <div className="showcase__foot">
        <label className="showcase__jump cat-select">
          <span className="visually-hidden">{dict.jump}</span>
          <select
            value={product.category}
            onChange={(e) => {
              const i = products.findIndex((p) => p.category === e.target.value);
              if (i >= 0) go(i);
            }}
          >
            {groups.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        <ScrollToProductGrid target={gridId} label={dict.scroll} />
        <p className="showcase__index" aria-hidden="true">
          <span>{String(view.active + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')}
        </p>
      </div>
    </section>
  );
}
