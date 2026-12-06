import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductHero from '@/components/ProductHero';
import ProductGrid from '@/components/ProductGrid';
import ZoomLightbox from '@/components/ZoomLightbox';
import { LOCALES, getDict, t, type Locale } from '@/i18n';
import { getCollections, getProducts, getProject, getProjects, IS_PRODUCTION, toCard } from '@/lib/content';

export async function generateStaticParams() {
  const projects = await getProjects();
  return LOCALES.flatMap((locale) => projects.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getProject(slug);
  if (!p) return {};
  return {
    title: t(p.name, locale),
    description: t(p.intro, locale),
    openGraph: { images: p.hero ? [p.hero] : [] },
    alternates: { languages: { vi: `/vi/projects/${slug}`, en: `/en/projects/${slug}` } },
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const p = await getProject(slug);
  if (!p) notFound();
  const d = getDict(locale);
  const dp = d.projects;
  const [products, collections] = await Promise.all([getProducts(), getCollections()]);
  const used = p.products.map((s) => products.find((x) => x.slug === s)).filter((x) => x !== undefined);
  const name = t(p.name, locale);
  const typeLabel = dp.types[p.type] ?? p.type;
  const facts = [
    { k: dp.facts.type, v: typeLabel },
    { k: dp.facts.location, v: t(p.location, locale) },
    { k: dp.facts.year, v: p.year },
    { k: dp.facts.client, v: p.client },
    { k: dp.facts.pieces, v: p.pieces ? String(p.pieces) : '' },
  ].filter((f) => f.v);
  const quoteHref = (() => {
    const q = new URLSearchParams({ ptype: p.type === 'resort' || p.type === 'hotel' ? 'hospitality' : p.type === 'cafe' || p.type === 'restaurant' ? 'fnb' : p.type === 'office' ? 'commercial' : p.type === 'other' ? 'other' : 'residential', ref: name });
    if (used.length) q.set('products', used.map((x) => x.slug).join(','));
    return `/${locale}/quote?${q}`;
  })();
  const tag = p.placeholder ? dp.placeholder : undefined;

  return (
    <article className="project page-enter" data-zoom-scope>
      {p.hero && (
        <ProductHero
          key={p.slug}
          image={p.hero}
          mobile={null}
          alt={name}
          focus={p.heroFocus}
          focusMobile={p.heroFocus}
          cutout={false}
          collection={{ name: [typeLabel, t(p.location, locale)].filter(Boolean).join(' · '), href: `/${locale}/projects?type=${p.type}` }}
          name={name}
          designer={p.year}
          target="intro"
          scrollLabel={dp.scrollDown}
          tag={tag}
        />
      )}

      <section id="intro" tabIndex={-1} className="container project__brief" data-rule>
        <div data-reveal>
          {!IS_PRODUCTION && p.sample && <span className="badge-sample">{d.common.sample}</span>}
          <dl className="project__facts">
            {facts.map((f) => (
              <div key={f.k}>
                <dt>{f.k}</dt>
                <dd>{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div data-reveal style={{ '--d': '120ms' } as React.CSSProperties}>
          {t(p.intro, locale) && <p className="lead">{t(p.intro, locale)}</p>}
          {t(p.need, locale) && (
            <>
              <h2 className="eyebrow project__h">{dp.need}</h2>
              <p className="prose">{t(p.need, locale)}</p>
            </>
          )}
          {t(p.solution, locale) && (
            <>
              <h2 className="eyebrow project__h">{dp.solution}</h2>
              <p className="prose">{t(p.solution, locale)}</p>
            </>
          )}
        </div>
      </section>

      {p.gallery.length > 0 && (
        <section className="project__gallery" aria-label={dp.gallery}>
          {p.gallery.map((src, i) => (
            <button
              key={src}
              type="button"
              className={`project__shot${i % 3 === 0 ? ' project__shot--wide' : ''}`}
              data-zoom={src}
              data-zoom-alt={`${name} · ${i + 1}`}
              data-zoom-caption={name}
              aria-label={`${d.product.enlarge}: ${name} ${i + 1}`}
              data-reveal
            >
              <Image src={src} alt="" fill sizes={i % 3 === 0 ? '100vw' : '50vw'} />
              {tag && <span className="ph-tag">{tag}</span>}
            </button>
          ))}
        </section>
      )}

      {p.gallery.length > 1 && (
        <section className="container project__index" aria-labelledby="index-h">
          <h2 id="index-h" className="eyebrow project__index-h">{dp.index}</h2>
          <ol className="project__index-grid" data-rule>
            {p.gallery.map((src, i) => (
              <li key={src}>
                <button
                  type="button"
                  className="project__index-item"
                  data-zoom={src}
                  data-zoom-alt={`${name} · ${i + 1}`}
                  data-zoom-caption={name}
                  aria-label={`${d.product.enlarge}: ${name} ${i + 1}`}
                >
                  <span className="project__index-thumb">
                    <Image src={src} alt="" fill sizes="(min-width: 960px) 10vw, 25vw" />
                  </span>
                  <span className="project__index-n">{String(i + 1).padStart(2, '0')}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {p.quote && t(p.quote.text, locale) && (
        <section className="container project__quote" data-reveal>
          <blockquote>
            <p>“{t(p.quote.text, locale)}”</p>
            {t(p.quote.by, locale) && <footer>{t(p.quote.by, locale)}</footer>}
          </blockquote>
        </section>
      )}

      {used.length > 0 && (
        <section className="section project__used" aria-labelledby="used-h">
          <h2 id="used-h" className="eyebrow container project__used-h">{dp.used}</h2>
          <ProductGrid cards={used.map((x) => toCard(x, locale, collections))} locale={locale} />
        </section>
      )}

      <section className="project__cta on-moss woven">
        <div className="container project__cta-inner" data-reveal>
          <h2 className="section-head__title">{dp.ctaTitle}</h2>
          <p className="lead">{dp.ctaBody}</p>
          <Link href={quoteHref} className="btn btn--gold">
            {dp.cta} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <ZoomLightbox labels={{ close: d.nav.close, prev: d.product.prev, next: d.product.next, zoomIn: d.product.zoomIn, zoomOut: d.product.zoomOut, hint: d.product.zoomHint }} />
    </article>
  );
}
