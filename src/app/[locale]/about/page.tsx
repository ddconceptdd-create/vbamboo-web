import type { Metadata } from 'next';
import Link from 'next/link';
import AboutHero from '@/components/AboutHero';
import Media from '@/components/Media';
import { getDict, t, type Locale } from '@/i18n';
import { getAbout } from '@/lib/content';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(locale).nav.about };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const a = await getAbout();
  return (
    <div className="about page-enter" data-page-theme="forest">
      <AboutHero
        image={a?.heroImage ?? null}
        lines={t(a?.title, locale).split(/\s+[–—-]\s+|,\s+/).filter(Boolean)}
        target="intro"
        scrollLabel={d.product.scrollDown}
      />

      <section className="section about-lead" id="intro" tabIndex={-1}>
        <div className="container">
          <p className="about-lead__text" data-reveal>{t(a?.lead, locale)}</p>
        </div>
      </section>

      <div className="chapters">
        {(a?.chapters ?? []).map((c, i) => (
          <section key={i} className="chapter container" data-flip={i % 2 ? '' : undefined}>
            <Media src={c.image} alt={t(c.alt, locale)} ratio="4 / 5" sizes="(min-width: 960px) 45vw, 100vw" reveal className="chapter__img" />
            <div className="chapter__text">
              <span className="eyebrow" data-reveal>{String(i + 1).padStart(2, '0')} · {t(c.eyebrow, locale)}</span>
              <h2 className="section-head__title" data-reveal>{t(c.title, locale)}</h2>
              <div className="prose" data-reveal style={{ '--d': '120ms' } as React.CSSProperties}>
                {t(c.text, locale)
                  .split(/\n\s*\n/)
                  .map((para, j) => (
                    <p key={j}>{para}</p>
                  ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      {a?.quote && t(a.quote, locale) && (
        <section className="about-quote">
          {a.quoteImage && (
            <div className="about-quote__media" aria-hidden="true">
              <Media src={a.quoteImage} alt="" sizes="100vw" />
            </div>
          )}
          <blockquote className="container about-quote__text" data-reveal>
            <p>{t(a.quote, locale)}</p>
          </blockquote>
        </section>
      )}

      {(a?.principles?.length ?? 0) > 0 && (
        <section className="section principles woven" aria-labelledby="values-h">
          <div className="container">
            <span className="logo logo--emblem principles__mark" aria-hidden="true" data-reveal="fade" />
            <h2 id="values-h" className="principles__title caps" data-reveal>{d.common.values}</h2>
            <ol className="principles__list">
              {a!.principles.map((p, i) => (
                <li key={i} data-reveal style={{ '--d': `${i * 120}ms` } as React.CSSProperties}>
                  <h3 className="caps">{t(p.title, locale)}</h3>
                  <p>{t(p.text, locale)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="visit">
        <div className="container visit__inner" data-reveal>
          <h2 className="section-head__title">{d.home.collectionsTitle}</h2>
          <Link href={`/${locale}/collections`} className="btn btn--ghost">{d.nav.collections}</Link>
        </div>
      </section>
    </div>
  );
}
