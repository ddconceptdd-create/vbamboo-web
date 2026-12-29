import ProductCard, { type CardProduct } from './ProductCard';
import type { Locale } from '@/i18n';

/**
 * The one product grid of the site (all products, filters, collections, related, home):
 * full width, 4 / 3 / 2 equal columns, cards revealed row by row.
 */
export default function ProductGrid({
  cards,
  locale,
  className = '',
  view,
  priorityCount = 0,
}: {
  cards: CardProduct[];
  locale: Locale;
  className?: string;
  view?: 'studio' | 'room';
  /** How many leading studio images load first (the first row). */
  priorityCount?: number;
}) {
  return (
    <div className={`product-grid ${className}`} data-view={view}>
      {cards.map((p, i) => (
        <ProductCard key={p.slug} p={p} locale={locale} slot={i % 3} delay={(i % 4) * 50} priority={i < priorityCount} />
      ))}
    </div>
  );
}
