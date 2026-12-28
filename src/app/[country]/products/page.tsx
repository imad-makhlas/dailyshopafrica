import type { Metadata } from "next";
import { CatalogView } from "@/components/storefront/catalog-view";
import { getMarketCategories, requireMarket } from "@/data/storefront";
import { catalogMetadata } from "@/domain/seo";

export async function generateMetadata({ params, searchParams }: PageProps<"/[country]/products">): Promise<Metadata> {
  const { country } = await params;
  const [market, query] = await Promise.all([requireMarket(country), searchParams]);
  return catalogMetadata({
    title: `Catalogue – ${market.name}`,
    description: `Parcourez le catalogue DailyShop Africa pour ${market.name}, les nouveautés et les caractéristiques de chaque produit.`,
    path: `/${country}/products`, locale: market.locale,
  }, query);
}

export default async function Catalog({ params, searchParams }: PageProps<"/[country]/products">) {
  const { country } = await params;
  const [market, categories, search] = await Promise.all([requireMarket(country), getMarketCategories(country), searchParams]);
  return <CatalogView market={market} categories={categories} search={search} />;
}
