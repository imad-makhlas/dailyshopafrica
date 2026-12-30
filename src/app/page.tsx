import { redirect } from "next/navigation";
import { StoreFooter, StoreHeader } from "@/components/storefront/chrome";
import { StoreHome } from "@/components/storefront/store-home";
import { MobileStoreHome } from "@/components/storefront/mobile-store-home";
import mobileStyles from "@/components/storefront/mobile-store-home.module.css";
import { StructuredData } from "@/components/storefront/structured-data";
import { getHomeListings, getMarketCategories, getMarkets } from "@/data/storefront";
import { getStorefrontLanguage } from "@/data/storefront-language";
import { publicMetadata, siteOrigin } from "@/domain/seo";

export async function generateMetadata() {
  const language = await getStorefrontLanguage();
  const title = language === "en" ? "Everyday life, reimagined" : "Le quotidien, autrement";
  return publicMetadata({
    title,
    description: language === "en"
      ? "Discover the DailyShop Africa selection, new arrivals and offers available in your country."
      : "Découvrez la sélection DailyShop Africa pour le quotidien, les nouveautés et les offres disponibles dans votre pays.",
    path: "/",
    locale: language,
    images: [{ src: "/images/desktop-storefront.webp", alt: title, kind: "IMAGE" }],
  });
}

export default async function Index({ searchParams }: PageProps<"/">) {
  const search = await searchParams;
  const catalogQuery = new URLSearchParams();
  for (const key of ["country", "q", "sort", "page"]) {
    const value = search[key];
    if (typeof value === "string" && value) catalogQuery.set(key, value);
  }
  if (catalogQuery.size) redirect(`/products?${catalogQuery}`);

  const [markets, categories, { arrivals, selection, campaigns }] = await Promise.all([
    getMarkets(), getMarketCategories(), getHomeListings(),
  ]);
  return <>
    <StructuredData data={{ "@context": "https://schema.org", "@type": "WebSite", name: "DailyShop Africa", url: siteOrigin }} />
    <StoreHeader categories={categories} />
    <main id="contenu">
      <div className={mobileStyles.desktopHome}>
        <StoreHome supportMarket={markets.length === 1 ? markets[0] : undefined} categories={categories}
          arrivals={arrivals} selection={selection} campaigns={campaigns} />
      </div>
      <MobileStoreHome categories={categories} selection={selection} />
    </main>
    <StoreFooter markets={markets} />
  </>;
}
