import { redirect } from "next/navigation";
import { CatalogView } from "@/components/storefront/catalog-view";
import { StoreFooter, StoreHeader } from "@/components/storefront/chrome";
import { getMarketCategories, getMarkets } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import { filtersSchema } from "@/domain/catalog";
import { catalogMetadata, noIndex } from "@/domain/seo";

export async function generateMetadata({ searchParams }: PageProps<"/products">) {
  const [query, t, language] = await Promise.all([searchParams, getStorefrontCopy(), getStorefrontLanguage()]);
  const metadata = catalogMetadata({
    title: t.allProducts,
    description: language === "en" ? "Browse the DailyShop Africa catalog by country and see local prices."
      : "Parcourez les produits de DailyShop Africa, comparez les sélections par pays et consultez les prix locaux.",
    path: "/products",
    locale: language,
  }, query);
  return query.country ? { ...metadata, alternates: undefined, robots: noIndex } : metadata;
}

export default async function Catalog({ searchParams }: PageProps<"/products">) {
  const [markets, categories, search] = await Promise.all([getMarkets(), getMarketCategories(), searchParams]);
  const { q, sort, category, page, maxPrice } = filtersSchema.parse(search);
  const country = markets.find(({ code }) => code === search.country)?.code;
  if (country) {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (category) query.set("category", category);
    if (sort !== "featured") query.set("sort", sort);
    if (maxPrice) query.set("maxPrice", String(maxPrice));
    if (page > 1) query.set("page", String(page));
    redirect(`/${country}/products${query.size ? `?${query}` : ""}`);
  }
  return <>
    <StoreHeader categories={categories} search={q} />
    <main id="contenu">
      <CatalogView markets={markets} categories={categories} search={search} />
    </main>
    <StoreFooter markets={markets} />
  </>;
}
