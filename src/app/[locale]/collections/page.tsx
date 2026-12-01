import type { Metadata } from 'next';
import CollectionExperience from '@/components/collection/CollectionExperience';
import type { ExperienceCollection } from '@/components/collection/types';
import { categoryLabel, getDict, t, type Locale } from '@/i18n';
import { getCollections, getProducts, productName } from '@/lib/content';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = getDict(locale);
  return { title: d.collections.title, description: d.collections.lead };
}

/** Full-screen collections with a detail view in the same scene; see src/components/collection/. */
export default async function CollectionsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const [collections, products] = await Promise.all([getCollections(), getProducts()]);

  const list = collections.map((c): ExperienceCollection => {
    const pieces = products.filter((p) => c.productIds.includes(p.slug));
    // The collection's own film, else the film of its featured piece.
    const film = c.film ?? pieces.find((p) => p.slug === c.featuredProductId)?.film ?? null;
    return {
      id: c.id,
      slug: c.slug,
      href: `/${locale}/collections/${c.slug}`,
      name: c.name,
      tagline: t(c.tagline, locale),
      intro: t(c.intro, locale),
      count: d.common.pieces(pieces.length),
      image: c.cinema.image,
      alt: t(c.heroAlt, locale),
      focus: c.cinema.focus,
      cutout: c.cinema.cutout,
      film: film && { ...film, poster: c.filmPoster, focus: c.filmFocus },
      products: pieces.map((p) => ({
        slug: p.slug,
        href: `/${locale}/products/${p.slug}`,
        name: productName(p, locale),
        type: t(p.typeLabel, locale) || categoryLabel(p.category, locale, true),
        image: p.galleryCard.image,
        cutout: p.galleryCard.cutout,
        focus: p.galleryCard.focus,
        alt: productName(p, locale),
      })),
    };
  });
  if (!list.length) return null;

  return (
    <CollectionExperience
      collections={list}
      labels={{
        ...d.collections.experience,
        title: d.collections.title,
        pieces: d.collections.pieces,
        story: d.collections.scrollOn,
        pause: d.home.pauseVideo,
        play: d.home.playVideo,
        prev: d.home.slidesPrev,
        next: d.home.slidesNext,
        show: d.home.slidesShow,
      }}
    />
  );
}
