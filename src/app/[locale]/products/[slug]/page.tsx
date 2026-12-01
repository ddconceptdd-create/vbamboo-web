import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductDetailTemplate from '@/components/product/ProductDetailTemplate';
import { LOCALES, t, type Locale } from '@/i18n';
import { getProduct, getProducts, productName } from '@/lib/content';

export async function generateStaticParams() {
  const products = await getProducts();
  return LOCALES.flatMap((locale) => products.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  return {
    title: productName(p, locale),
    description: t(p.summary, locale) || `${t(p.typeLabel, locale)} · VBamboo`,
    openGraph: { images: [p.cardImage ?? p.heroImage ?? '/brand/cover.webp'] },
    alternates: { languages: { vi: `/vi/products/${slug}`, en: `/en/products/${slug}` } },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  return <ProductDetailTemplate p={p} locale={locale} />;
}
