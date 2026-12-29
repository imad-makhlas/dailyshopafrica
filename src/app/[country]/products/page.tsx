import type { Metadata } from "next";
import { CatalogView } from "@/components/storefront/catalog-view";
import { getMarketCategories, getMarkets, requireMarket } from "@/data/storefront";
import { getStorefrontLanguage } from "@/data/storefront-language";
import { catalogMetadata } from "@/domain/seo";

export async function generateMetadata({ params, searchParams }: PageProps<"/[country]/products">): Promise<Metadata> {
  const { country } = await params;
  const [market, query, language] = await Promise.all([requireMarket(country), searchParams, getStorefrontLanguage()]);
  return catalogMetadata({
    title: `${language === "en" ? "Catalog" : "Catalogue"} – ${market.name}`,
    description: language === "en" ? `Browse the DailyShop Africa catalog for ${market.name} and see new arrivals and product details.`
      : `Parcourez le catalogue DailyShop Africa pour ${market.name}, les nouveautés et les caractéristiques de chaque produit.`,
    path: `/${country}/products`, locale: language === "en" ? language : market.locale,
  }, query);
}

export default async function Catalog({ params, searchParams }: PageProps<"/[country]/products">) {
  const { country } = await params;
  const [market, markets, categories, search] = await Promise.all([requireMarket(country), getMarkets(), getMarketCategories(country), searchParams]);
  return <CatalogView market={market} markets={markets} categories={categories} search={search} />;
}
