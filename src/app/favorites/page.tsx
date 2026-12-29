import { StoreFooter, StoreHeader } from "@/components/storefront/chrome";
import { CatalogView } from "@/components/storefront/catalog-view";
import { getMarketCategories, getMarkets } from "@/data/storefront";
import { getStorefrontCopy } from "@/data/storefront-language";
import { noIndex } from "@/domain/seo";

export async function generateMetadata() {
  return { title: (await getStorefrontCopy()).mobileHome.myFavorites, robots: noIndex };
}

export default async function Favorites({ searchParams }: PageProps<"/favorites">) {
  const [markets, categories, search] = await Promise.all([getMarkets(), getMarketCategories(), searchParams]);
  return <>
    <StoreHeader categories={categories} />
    <main id="contenu">
      <CatalogView markets={markets} categories={categories} search={search} savedOnly />
    </main>
    <StoreFooter markets={markets} />
  </>;
}
