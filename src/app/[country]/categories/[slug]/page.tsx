import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/storefront/catalog-view";
import { getMarketCategories, requireMarket } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import { catalogMetadata, marketMetadataCopy } from "@/domain/seo";

export async function generateMetadata({ params, searchParams }: PageProps<"/[country]/categories/[slug]">): Promise<Metadata> {
  const { country, slug } = await params;
  const [market, categories, query, language, t] = await Promise.all([
    requireMarket(country), getMarketCategories(country), searchParams, getStorefrontLanguage(), getStorefrontCopy(),
  ]);
  const category = categories.find((entry) => entry.slug === slug);
  if (!category) notFound();
  const copy = marketMetadataCopy(market, language);
  return catalogMetadata({
    title: `${category.name} – ${copy.name}`,
    description: copy.categoryDescription(category.name),
    path: `/${country}/categories/${slug}`, locale: copy.locale,
    images: [{ src: category.image, alt: category.name, kind: "IMAGE" }],
  }, query, { category: slug, pageLabel: t.catalog.page.toLocaleLowerCase(language) });
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[country]/categories/[slug]">) {
  const { country, slug } = await params;
  const [market, categories, search] = await Promise.all([requireMarket(country), getMarketCategories(country), searchParams]);
  if (!categories.some((category) => category.slug === slug)) notFound();
  return <CatalogView market={market} categories={categories} search={search} category={slug} />;
}
