import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Media from '@/components/Media';
import CollectionHero from '@/components/CollectionHero';
import ProductGrid from '@/components/ProductGrid';
import { LOCALES, categoryLabel, getDict, t, type Locale } from '@/i18n';
import { getCollection, getCollections, getProducts, IS_PRODUCTION, productName, toCard } from '@/lib/content';

export async function generateStaticParams() {
  const cs = await getCollections();
  return LOCALES.flatMap((locale) => cs.map((c) => ({ locale, slug: c.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = await getCollection(slug);
  return c ? { title: c.name, description: t(c.intro, locale) } : {};
}

/**
 * A collection is told as a sequence: wide landscape → introduction →
 * close-up textures → the pieces in their setting → each piece.
 */
export default async function CollectionPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const c = await getCollection(slug);
  if (!c) notFound();
  const d = getDict(locale);
  const products = (await getProducts()).filter((p) => p.collection === c.slug);
  const all = await getCollections();
  const next = all.length > 1 ? all[(all.findIndex((x) => x.slug === c.slug) + 1) % all.length] : null;
  // "The Nobility" → "The" + italic "Nobility", as in the reference's mixed headline.
  const words = c.name.split(' ');
  const nameTail = words.pop() ?? c.name;
  const nameHead = words.join(' ');
  const secondPhoto = c.opening && c.opening !== c.heroImage ? c.opening : (c.textures[0]?.image ?? null);

  return (
    <div className="collection page-enter">
      <CollectionHero
        locale={locale}
        name={c.name}
        tagline={t(c.tagline, locale)}
        eyebrow={d.collections.title}
        image={c.heroImage}
        alt={t(c.heroAlt, locale)}
        position={c.namePosition}
        tone={c.nameTone}
        pieces={c.hotspots
          .map((h) => {
            const p = products.find((x) => x.slug === h.slug);
            return p
              ? { slug: p.slug, name: productName(p, locale), type: t(p.typeLabel, locale) || categoryLabel(p.category, locale, true), x: h.x, y: h.y, thumb: p.heroStyle === 'cutout' ? p.heroImage : null }
              : null;
          })
          .filter((x) => x !== null)}
        labels={{ inFrame: d.collections.inFrame, view: d.common.viewProduct }}
        badge={!IS_PRODUCTION && c.sample ? <span className="badge-sample">{d.common.sample}</span> : null}
      />

      {/* Reference layout (2026-12-06): cells divided by gold lines with bamboo nodes
          where they meet (rules.css, "cr"). Lines draw once as each row comes in. */}
      <div className="cr" id="story">
        {/* A: name and tagline | the setting */}
        <section className="cr-row cr-row--a" data-rule aria-label={c.name}>
          <div className="cr-cell cr-cell--text">
            <p className="eyebrow" data-reveal>{d.collections.title}</p>
            <h2 className="cr-title" data-reveal>
              {nameHead && <>{nameHead} </>}
              <em>{nameTail}</em>
            </h2>
            {t(c.tagline, locale) && (
              <p className="cr-tagline" data-reveal style={{ '--d': '120ms' } as React.CSSProperties}>
                {t(c.tagline, locale)}
              </p>
            )}
            <a className="cr-link" href="#pieces" data-reveal style={{ '--d': '220ms' } as React.CSSProperties}>
              {d.collections.seePieces}
            </a>
          </div>
          <div className="cr-cell cr-cell--photo">
            {(c.settingImage || c.heroImage) && (
              <Media src={c.settingImage || c.heroImage} alt={t(c.settingAlt, locale)} ratio="4 / 5" sizes="(min-width: 960px) 55vw, 100vw" reveal />
            )}
          </div>
        </section>

        {/* B: a second photograph | the sketch, with the introduction set large at the foot */}
        <section className="cr-row cr-row--b" data-rule aria-label={t(c.tagline, locale) || c.name}>
          <div className="cr-cell cr-cell--photo">
            {secondPhoto && <Media src={secondPhoto} alt={c.name} ratio="4 / 5" sizes="(min-width: 960px) 45vw, 100vw" reveal />}
          </div>
          <div className="cr-cell cr-cell--plan">
            {c.sketch && (
              <div className="cr-sketch" aria-hidden="true" data-reveal="fade">
                <Image src={c.sketch} alt="" fill sizes="(min-width: 960px) 24vw, 60vw" />
              </div>
            )}
            {t(c.intro, locale) && (
              <p className="cr-statement" data-reveal style={{ '--d': '150ms' } as React.CSSProperties}>
                {t(c.intro, locale)}
              </p>
            )}
          </div>
        </section>

        {/* C: materials, three cells */}
        {c.textures.length > 0 && (
          <section className="cr-row cr-row--c" data-rule aria-label={d.collections.textures}>
            <p className="eyebrow cr-row__label">{d.collections.materialsLead}</p>
            <div className="cr-trio">
              {c.textures.map((x, i) => (
                <figure key={i} className="cr-trio__cell">
                  <Media src={x.image} alt={t(x.caption, locale)} ratio="4 / 5" sizes="(min-width: 960px) 30vw, 100vw" reveal delay={i * 140} />
                  <figcaption>
                    <span className="cr-trio__n">{String(i + 1).padStart(2, '0')}</span>
                    {t(x.caption, locale)}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* D: the quote, small and centred, with a quiet call to action */}
        {t(c.story, locale) && (
          <section className="cr-row cr-row--d" data-rule>
            <blockquote className="cr-quote" data-reveal>
              <p>{t(c.story, locale)}</p>
            </blockquote>
            <Link className="cr-link" href={`/${locale}/quote`}>
              {d.collections.askQuote}
            </Link>
          </section>
        )}

        {/* E: the pieces */}
        <section className="cr-row cr-row--e" id="pieces" data-rule aria-labelledby="pieces-h">
          <header className="cr-head">
            <h2 id="pieces-h" className="cr-head__title">
              {d.collections.pieces}
            </h2>
            <p className="cr-head__count">{products.length.toString().padStart(2, '0')}</p>
          </header>
          <ProductGrid
            cards={products.map((p) => ({ ...toCard(p, locale, [c]), eyebrow: categoryLabel(p.category, locale, true) }))}
            locale={locale}
          />
        </section>
      </div>

      {/* F: next collection, full bleed, framed by the gold lines on hover */}
      {next && next.slug !== c.slug && (
        <Link href={`/${locale}/collections/${next.slug}`} className="cr-next" data-rule>
          {(next.heroImage || next.opening) && (
            <Image src={(next.heroImage || next.opening) as string} alt="" fill sizes="100vw" className="cr-next__img" />
          )}
          <span className="cr-next__shade" aria-hidden="true" />
          <span className="cr-next__frame" aria-hidden="true" />
          <span className="cr-next__text">
            <span className="cr-next__eyebrow">{d.collections.next}</span>
            <span className="cr-next__name">{next.name}</span>
          </span>
        </Link>
      )}
    </div>
  );
}
