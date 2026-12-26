import type { Metadata } from "next";
import { CatalogView } from "@/components/storefront/catalog-view";
import { getMarketCategories, requireMarket } from "@/data/storefront";

export async function generateMetadata({ params }: PageProps<"/[country]/products">): Promise<Metadata> {
  const { country } = await params;
  return { title: "Tous les produits", alternates: { canonical: `/${country}/products` } };
}

export default async function Catalog({ params, searchParams }: PageProps<"/[country]/products">) {
  const { country } = await params;
  const [market, categories, search] = await Promise.all([requireMarket(country), getMarketCategories(country), searchParams]);
  return <CatalogView market={market} categories={categories} search={search} />;
}
