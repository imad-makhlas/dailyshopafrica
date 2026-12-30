import type { Metadata } from "next";
import { CatalogView } from "@/components/storefront/catalog-view";
import { getMarketCategories, getMarkets, requireMarket } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import { catalogMetadata, marketMetadataCopy } from "@/domain/seo";

export async function generateMetadata({ params, searchParams }: PageProps<"/[country]/products">): Promise<Metadata> {
  const { country } = await params;
  const [market, query, language, t] = await Promise.all([requireMarket(country), searchParams, getStorefrontLanguage(), getStorefrontCopy()]);
  const copy = marketMetadataCopy(market, language);
  return catalogMetadata({
    title: `${t.mobileHome.catalog} – ${copy.name}`,
    description: copy.catalogDescription,
    path: `/${country}/products`, locale: copy.locale,
  }, query, { pageLabel: t.catalog.page.toLocaleLowerCase(language) });
}

export default async function Catalog({ params, searchParams }: PageProps<"/[country]/products">) {
  const { country } = await params;
  const [market, markets, categories, search] = await Promise.all([requireMarket(country), getMarkets(), getMarketCategories(country), searchParams]);
  return <CatalogView market={market} markets={markets} categories={categories} search={search} />;
}
