import ProductGrid from '@/components/ProductGrid';
import type { CardProduct } from '@/components/ProductCard';
import type { Locale } from '@/i18n';

/** Related pieces: the site's one product grid, 4 columns, hover to the room view. */
export default function RelatedProducts({ title, cards, locale }: { title: string; cards: CardProduct[]; locale: Locale }) {
  if (!cards.length) return null;
  return (
    <section className="ed-related" aria-label={title}>
      <h2 className="ed-related__title eyebrow">{title}</h2>
      <ProductGrid cards={cards} locale={locale} />
    </section>
  );
}
