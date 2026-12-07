import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Dots, Reveal } from '@/components/collection-story/parts';
import StoryFilm from '@/components/collection-story/StoryFilm';
import StoryFloat from '@/components/collection-story/StoryFloat';
import StoryHero from '@/components/collection-story/StoryHero';
import StoryPortrait from '@/components/collection-story/StoryPortrait';
import { LOCALES, categoryLabel, getDict, t, type Locale } from '@/i18n';
import { dimensionsState, getCollection, getCollections, getHome, getProducts, getSite, IS_PRODUCTION, productName } from '@/lib/content';

export async function generateStaticParams() {
  const cs = await getCollections();
  return LOCALES.flatMap((locale) => cs.map((c) => ({ locale, slug: c.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = await getCollection(slug);
  return c ? { title: c.name, description: t(c.intro, locale) } : {};
}

const two = (n: number) => String(n).padStart(2, '0');

/**
 * A collection told like an architect's project page: the opening photograph
 * with a drawing card, the concept beside the setting, a drawing beside the
 * featured piece, the film, the materials, the pieces on a ruled grid, the
 * other collections in the dark, and the next collection. Hairlines with small
 * dots at their crossings hold the page together, as on a drawing sheet.
 */
export default async function CollectionPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const [c, collections, allProducts, site, home] = await Promise.all([getCollection(slug), getCollections(), getProducts(), getSite(), getHome()]);
  if (!c) notFound();
  const d = getDict(locale);
  const s = d.collections.story;
  const products = allProducts.filter((p) => p.collection === c.slug);
  const featured = products.find((p) => p.slug === c.featuredProductId) ?? products[0] ?? null;
  // The line drawing on the card: the featured piece's, else the first piece that has one.
  const drawn = [featured, ...products].find((p) => p?.drawings.some((x) => x.line ?? x.image));
  const drawing = drawn?.drawings.find((x) => x.line) ?? drawn?.drawings[0] ?? null;
  const film = c.film ?? featured?.film ?? null;
  const index = collections.findIndex((x) => x.slug === c.slug);
  const next = collections.length > 1 ? collections[(index + 1) % collections.length] : null;
  const others = collections.filter((x) => x.slug !== c.slug);
  const name = (p: (typeof products)[number]) => productName(p, locale);
  const type = (p: (typeof products)[number]) => t(p.typeLabel, locale) || categoryLabel(p.category, locale, true);
  const dims = featured && dimensionsState(featured) !== 'hidden' ? featured.dimensions : null;
  const story = t(c.story, locale);
  const intro = t(c.intro, locale);
  const tagline = t(c.tagline, locale);
  const href = (p: { slug: string }) => `/${locale}/products/${p.slug}`;
  // The featured piece as a portrait: its transparent cut-out.
  const portrait = featured ? (featured.cardCutout ?? (featured.heroStyle === 'cutout' && /\.(webp|png)$/i.test(featured.heroImage ?? '') ? featured.heroImage : null)) : null;
  const links = [
    site?.instagram && { label: 'Instagram', href: site.instagram },
    site?.facebook && { label: 'Facebook', href: site.facebook },
    site?.linkedin && { label: 'LinkedIn', href: site.linkedin },
    site?.phone && { label: site.phone, href: `tel:${site.phone.replace(/\s/g, '')}` },
    { label: d.nav.contact, href: `/${locale}/contact` },
  ].filter((x): x is { label: string; href: string } => Boolean(x));

  return (
    <div className="cs page-enter">
      {/* 01 — Opening photograph, name, and the drawing card */}
      <StoryHero
        image={c.cinema.image}
        focus={c.cinema.focus}
        alt={t(c.heroAlt, locale)}
        name={c.name}
        badge={!IS_PRODUCTION && c.sample ? d.common.sample : null}
        card={{
          drawing: drawing ? (drawing.line ?? drawing.image) : null,
          drawingDark: !drawing?.line && drawing?.background === 'dark',
          lines: [`${s.pieces}: ${products.length}`, tagline, `${s.index} ${two(index + 1)} / ${two(collections.length)}`].filter(Boolean),
          more: s.about,
        }}
        scrollLabel={s.about}
      />

      {/* 02 — Concept beside the setting */}
      <section className="cs-row cs-split" id="concept" aria-labelledby="cs-concept">
        <Dots />
        <div className="cs-cell cs-cell--text">
          <Reveal as="h2" id="cs-concept" className="cs-display">
            {c.name}
            <br />
            <em>({s.pieceCount(products.length)})</em>
          </Reveal>
          {intro && (
            <Reveal as="p" className="cs-small cs-measure" delay={120}>
              {intro}
            </Reveal>
          )}
          <Reveal delay={220}>
            <a href="#pieces" className="cs-link">
              {s.viewPieces}
            </a>
          </Reveal>
        </div>
        <div className="cs-cell cs-cell--media">
          <Reveal mask className="cs-fill">
            {(c.settingImage ?? c.cinema.image) && (
              <Image src={(c.settingImage ?? c.cinema.image)!} alt={t(c.settingAlt, locale)} fill sizes="(min-width: 900px) 50vw, 100vw" />
            )}
          </Reveal>
          {tagline && <p className="cs-caption cs-caption--on">{tagline}</p>}
        </div>
      </section>

      {/* 03 — The featured piece beside a drawing and the collection's own words */}
      {featured && (
        <section className="cs-row cs-split cs-split--flip" aria-label={name(featured)}>
          <Dots />
          <div className="cs-cell cs-cell--media">
            <Reveal mask className="cs-fill">
              {(featured.opening.image ?? featured.galleryCard.image) && (
                <Image
                  src={(featured.opening.image ?? featured.galleryCard.image)!}
                  alt={t(featured.heroAlt, locale)}
                  fill
                  sizes="(min-width: 900px) 50vw, 100vw"
                  style={{ objectPosition: featured.opening.image ? featured.opening.focus : featured.galleryCard.focus }}
                />
              )}
            </Reveal>
            <Reveal className="cs-tag" delay={350}>
              <p className="cs-tag__name">{name(featured)}</p>
              <dl className="cs-tag__facts">
                <div>
                  <dt>{s.type}</dt>
                  <dd>{type(featured)}</dd>
                </div>
                {dims && (dims.width || dims.height) && (
                  <div>
                    <dt>{s.size}</dt>
                    <dd>{[dims.width, dims.depth, dims.height].filter(Boolean).join(' × ')} mm</dd>
                  </div>
                )}
                <div>
                  <dt>{s.collection}</dt>
                  <dd>{c.name}</dd>
                </div>
              </dl>
            </Reveal>
          </div>
          <div className="cs-cell cs-cell--sheet">
            <div className="cs-sheet__top">
              {c.textures.length > 0 && (
                <ul className="cs-thumbs" aria-hidden="true">
                  {c.textures.slice(0, 4).map((x, i) =>
                    x.image ? (
                      <li key={i}>
                        <Image src={x.image} alt="" fill sizes="48px" />
                      </li>
                    ) : null,
                  )}
                </ul>
              )}
              {drawing && (drawing.line ?? drawing.image) && (
                <figure className="cs-drawing" data-dark={(!drawing.line && drawing.background === 'dark') || undefined}>
                  <Reveal draw className="cs-drawing__img">
                    <Image src={(drawing.line ?? drawing.image)!} alt={`${t(drawing.caption, locale)}, ${drawn ? name(drawn) : ''}`} fill sizes="(min-width: 900px) 22vw, 60vw" />
                  </Reveal>
                  <figcaption className="cs-small">
                    {t(drawing.caption, locale)}
                    <br />
                    {drawn ? name(drawn) : ''}
                  </figcaption>
                </figure>
              )}
            </div>
            <div className="cs-sheet__bottom">
              <Reveal as="p" className="cs-lead">
                {t(featured.summary, locale) || intro}
              </Reveal>
              <Reveal delay={120}>
                <Link href={href(featured)} className="cs-link">
                  {s.discover} {name(featured)}
                </Link>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* 04 — The featured piece as a portrait in a dark room; a request card rises over it */}
      {featured && (
        <StoryPortrait
          locale={locale}
          piece={{ name: name(featured), slug: featured.slug, image: portrait }}
          statement={story || tagline}
          signature={{ name: 'VBamboo', role: s.signature }}
          aside={t(home?.introText, locale)}
          card={{ image: c.textures[0]?.image ?? c.settingImage, title: s.cardTitle }}
          links={links}
          collection={c.name}
          labels={{
            name: d.contact.name,
            email: d.contact.email,
            phone: d.contact.phone,
            send: s.send,
            sending: d.contact.sending,
            sent: s.sent,
            error: d.contact.error,
            consent: d.contact.consent,
            required: d.contact.required,
          }}
        />
      )}

      {/* 05 — A balance, in two halves */}
      <section className="cs-row cs-split cs-balance" aria-labelledby="cs-balance">
        <Dots />
        <div className="cs-cell cs-cell--text">
          <Reveal as="h2" id="cs-balance" className="cs-display">
            {s.balance[0]} <em>{s.balance[1]}</em>
            <br />
            {s.balance[2]}
          </Reveal>
        </div>
        <div className="cs-cell cs-cell--text">
          <Reveal as="p" className="cs-eyebrow">
            {s.servicesTitle}
          </Reveal>
          <Reveal as="p" className="cs-small cs-measure" delay={100}>
            {s.servicesText}
          </Reveal>
          <Reveal delay={180}>
            <Link href={`/${locale}/projects`} className="cs-link">
              {s.servicesLink}
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 06 — The film, full width, with one small tag */}
      {(film || c.settingImage) && (
        <section className="cs-row cs-film" aria-label={s.film}>
          <StoryFilm
            film={film}
            poster={c.settingImage ?? c.cinema.image}
            alt={t(c.settingAlt, locale)}
            labels={{ play: d.home.playVideo, pause: d.home.pauseVideo }}
          />
          {featured && (
            <Link href={href(featured)} className="cs-pill">
              {s.view} {name(featured)}
            </Link>
          )}
        </section>
      )}

      {/* 05 — Materials: a few words, then the close-ups in a ruled strip */}
      {c.textures.length > 0 && (
        <section className="cs-row cs-materials" aria-labelledby="cs-materials">
          <Dots />
          <div className="cs-materials__text">
            <Reveal as="h2" id="cs-materials" className="cs-eyebrow">
              {d.collections.textures}
            </Reveal>
            {tagline && (
              <Reveal as="p" className="cs-small cs-measure" delay={100}>
                {tagline}
              </Reveal>
            )}
            <Reveal delay={180}>
              <Link href={`/${locale}/quote`} className="cs-link">
                {s.quote}
              </Link>
            </Reveal>
          </div>
          <ul className="cs-strip" style={{ '--n': c.textures.length } as React.CSSProperties}>
            <Dots />
            {c.textures.map((x, i) => (
              <li key={i} className="cs-strip__item">
                <Reveal mask className="cs-strip__img" delay={i * 110}>
                  {x.image && <Image src={x.image} alt={t(x.caption, locale)} fill sizes="(min-width: 900px) 25vw, 50vw" />}
                </Reveal>
                <Reveal className="cs-progress" delay={300 + i * 110} />
                <p className="cs-caption">{t(x.caption, locale)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 06 — The pieces on a ruled grid */}
      <section className="cs-row cs-pieces" id="pieces" aria-labelledby="cs-pieces">
        <Dots />
        <header className="cs-pieces__head">
          <Reveal as="h2" id="cs-pieces" className="cs-display">
            {s.piecesTitle[0]}
            <br />
            <em>{s.piecesTitle[1]}</em>
          </Reveal>
          <Reveal className="cs-pieces__side" delay={120}>
            <p className="cs-eyebrow">{d.collections.pieces}</p>
            <p className="cs-small">{s.pieceCount(products.length)}</p>
          </Reveal>
        </header>
        <ul className="cs-grid">
          {products.map((p, i) => (
            <li key={p.slug} className="cs-grid__cell" data-shape={['tall', 'small', 'wide', 'small', 'small', 'wide'][i % 6]}>
              <Link href={href(p)} className="cs-piece">
                <Reveal mask className="cs-piece__img" delay={(i % 3) * 100}>
                  {p.galleryCard.image && (
                    <Image
                      src={p.galleryCard.image}
                      alt={name(p)}
                      fill
                      sizes="(min-width: 900px) 34vw, 50vw"
                      style={{ objectPosition: p.galleryCard.focus, objectFit: p.galleryCard.cutout ? 'contain' : 'cover' }}
                      data-cutout={p.galleryCard.cutout || undefined}
                    />
                  )}
                </Reveal>
                <span className="cs-progress cs-progress--hover" aria-hidden="true" />
                <span className="cs-piece__name">{name(p)}</span>
                <span className="cs-piece__type">{type(p)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 07 — The other collections, drifting in the dark */}
      {others.length > 0 && (
        <StoryFloat
          title={[s.othersTitle[0], s.othersTitle[1]]}
          cta={{ label: s.allCollections, href: `/${locale}/collections` }}
          images={[0, 1, 2, 3]
            .flatMap((k) => others.map((o) => [o.cinema.image, o.settingImage, o.opening, o.textures[0]?.image ?? null][k]))
            .filter((x): x is string => Boolean(x))
            .slice(0, 14)}
        />
      )}

      {/* 08 — Next collection */}
      {next && (
        <section className="cs-next">
          <Link href={`/${locale}/collections/${next.slug}`} className="cs-next__link">
            {next.cinema.image && <Image src={next.cinema.image} alt="" fill sizes="100vw" style={{ objectPosition: next.cinema.focus }} />}
            <span className="cs-next__shade" aria-hidden="true" />
            <span className="cs-next__text">
              <span className="cs-next__label">{s.next}</span>
              <span className="cs-next__name">{next.name}</span>
            </span>
          </Link>
        </section>
      )}
    </div>
  );
}
