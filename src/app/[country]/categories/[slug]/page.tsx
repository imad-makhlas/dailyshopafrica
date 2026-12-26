import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/storefront/catalog-view";
import { getMarketCategories, requireMarket } from "@/data/storefront";

export async function generateMetadata({ params }: PageProps<"/[country]/categories/[slug]">): Promise<Metadata> {
  const { country, slug } = await params;
  const category = (await getMarketCategories(country)).find((entry) => entry.slug === slug);
  if (!category) notFound();
  return { title: category.name, alternates: { canonical: `/${country}/categories/${slug}` } };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[country]/categories/[slug]">) {
  const { country, slug } = await params;
  const [market, categories, search] = await Promise.all([requireMarket(country), getMarketCategories(country), searchParams]);
  if (!categories.some((category) => category.slug === slug)) notFound();
  return <CatalogView market={market} categories={categories} search={search} category={slug} />;
}
