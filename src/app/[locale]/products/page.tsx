import type { Metadata } from 'next';
import ProductCatalog from '@/components/ProductCatalog';
import ProductShowcase from '@/components/showcase/ProductShowcase';
import { getDict, type Locale } from '@/i18n';
import { getCollections, getProducts, getSite, toCard, toShowcase } from '@/lib/content';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(locale).products.title };
}

export default async function ProductsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [products, collections, site] = await Promise.all([getProducts(), getCollections(), getSite()]);
  return (
    <div className="page-enter">
      <ProductShowcase products={products.map((p) => toShowcase(p, locale, collections, !!site?.showPrices))} locale={locale} gridId="catalog" />
      <div className="showcase-fade" aria-hidden="true" />
      <section id="catalog" tabIndex={-1} className="catalog catalog--compact">
        <ProductCatalog
          products={products.map((p) => toCard(p, locale, collections))}
          collections={collections.map((c) => ({ slug: c.slug, name: c.name }))}
          locale={locale}
        />
      </section>
    </div>
  );
}
