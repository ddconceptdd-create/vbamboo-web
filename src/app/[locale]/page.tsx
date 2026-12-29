import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import HeroImage from '@/components/HeroImage';
import HeroVideo from '@/components/HeroVideo';
import HomeCollections from '@/components/home/HomeCollections';
import { getCollections, getHome, getProducts, getStores } from '@/lib/content';
import { CATEGORIES, getDict, isLocale, t, type Locale } from '@/i18n';

/**
 * Home (design phase 2, 2026-12-11): four screens that the scroll snaps to.
 * 1 film · 2 collections, one full-screen photo each · 3 product groups, edge-to-edge tiles · 4 brand + visit on green.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const d = getDict(locale);
  const [collections, home, products, stores] = await Promise.all([getCollections(), getHome(), getProducts(), getStores()]);
  const heroCollection = collections.find((c) => c.slug === home?.heroCollection) ?? collections[0];
  const slides = collections.map((c) => ({
    slug: c.slug,
    href: `/${locale}/collections/${encodeURIComponent(c.slug)}`,
    name: c.name,
    image: c.heroImage ?? c.opening,
    focus: '50% 50%',
    alt: t(c.heroAlt, locale) || c.name,
  }));
  // One tile per group: the true-scale picture (content/home/group-<category>.webp), else the first studio shot or card.
  const categories = CATEGORIES.flatMap((c) => {
    const groupImage = home?.groupImages[c.slug];
    if (groupImage) return [{ slug: c.slug, name: c[locale], image: groupImage, cutout: false }];

    const group = products.filter((product) => product.category === c.slug);
    const first = group[0];
    let image = first?.galleryCard.image || first?.heroImage;
    for (const product of group) {
      const shot = product.gallery.find((item) => item.kind === 'studio' && item.image);
      if (shot?.image) {
        image = shot.image;
        break;
      }
    }
    // A cut-out (silhouette) has no ground of its own: show it whole on sand instead of filling the tile.
    return image ? [{ slug: c.slug, name: c[locale], image, cutout: /silhouette|\.png$/i.test(image.split(/[?#]/)[0] ?? '') }] : [];
  });
  const mapsUrl = stores[0]?.mapsUrl?.trim();

  return (
    <div className="home-snap">
      {/* 1 — Film */}
      <section className="hero hero--home" data-header-over="" aria-label="VBamboo">
        <div className="hero__media">
          <HeroImage src={home?.heroImage ?? heroCollection?.heroImage} mobileSrc={home?.heroImageMobile} alt={t(home?.heroAlt, locale)} />
          {home?.video && (
            <HeroVideo
              video={home.video}
              labels={{ pause: d.home.pauseVideo, play: d.home.playVideo, video: d.home.videoLabel, soundOn: d.home.soundOn, soundOff: d.home.soundOff }}
            />
          )}
        </div>
        <div className="hero__shade" aria-hidden="true" />
        <h1 className="hero__title-2026">{t(home?.heroTitle, locale) || '2026 COLLECTION'}</h1>
        <a href="#collections" className="hero__down" aria-label={d.home.toCollections}>
          <svg width="18" height="22" viewBox="0 0 18 22" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
            <path d="M9 1v19M2 13l7 7 7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </section>

      {/* 2 — Collections */}
      <span id="collections" className="home-anchor" aria-hidden="true" />
      <HomeCollections slides={slides} eyebrow={d.home.collectionsEyebrow} labels={{ prev: d.home.slidesPrev, next: d.home.slidesNext, show: d.home.slidesShow }} />

      {/* 3 — Product groups */}
      {categories.length > 0 && (
        <section className="hcat" aria-label={locale === 'vi' ? 'Nhóm sản phẩm' : 'Product categories'}>
          {categories.map((category) => (
            <Link key={category.slug} className="hcat__tile" data-fit={category.cutout ? 'contain' : undefined} href={`/${locale}/products?category=${encodeURIComponent(category.slug)}#catalog`}>
              <span className="hcat__media">
                <Image src={category.image} alt="" fill sizes="(min-width: 700px) 34vw, 50vw" quality={85} />
              </span>
              <span className="hcat__name">{category.name}</span>
            </Link>
          ))}
        </section>
      )}

      {/* 4 — Brand and visit, on the green ground */}
      <section className="hbrand" aria-labelledby="home-brand-title">
        <div className="hbrand__media">
          <Image src="/brand/bamboo-forest.webp" alt="" fill sizes="(min-width: 960px) 50vw, 100vw" quality={85} />
        </div>
        <div className="hbrand__copy">
          <h2 id="home-brand-title">{t(home?.introTitle, locale)}</h2>
          <p>{t(home?.introText, locale)}</p>
          <Link href={`/${locale}/about`}>
            {d.common.readMore} <span aria-hidden="true">→</span>
          </Link>
          <div className="hbrand__visit">
            <h3>{d.home.visitTitle}</h3>
            <p>{d.home.visitText}</p>
            {mapsUrl ? (
              <a href={mapsUrl} target="_blank" rel="noopener">
                {d.home.visitCta} <span aria-hidden="true">→</span>
              </a>
            ) : (
              <Link href={`/${locale}/stores`}>
                {d.home.visitCta} <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
