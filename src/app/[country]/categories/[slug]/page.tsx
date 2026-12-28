import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/storefront/catalog-view";
import { getMarketCategories, requireMarket } from "@/data/storefront";
import { catalogMetadata } from "@/domain/seo";

export async function generateMetadata({ params, searchParams }: PageProps<"/[country]/categories/[slug]">): Promise<Metadata> {
  const { country, slug } = await params;
  const [market, categories, query] = await Promise.all([requireMarket(country), getMarketCategories(country), searchParams]);
  const category = categories.find((entry) => entry.slug === slug);
  if (!category) notFound();
  return catalogMetadata({
    title: `${category.name} – ${market.name}`,
    description: `Explorez la sélection ${category.name} de DailyShop Africa pour ${market.name}. Consultez les photos, les caractéristiques et les prix des produits.`,
    path: `/${country}/categories/${slug}`, locale: market.locale,
    images: [{ src: category.image, alt: category.name, kind: "IMAGE" }],
  }, query, slug);
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[country]/categories/[slug]">) {
  const { country, slug } = await params;
  const [market, categories, search] = await Promise.all([requireMarket(country), getMarketCategories(country), searchParams]);
  if (!categories.some((category) => category.slug === slug)) notFound();
  return <CatalogView market={market} categories={categories} search={search} category={slug} />;
}
