import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreHome } from "@/components/storefront/store-home";
import { getHomeListings, getMarketCategories, requireMarket } from "@/data/storefront";
import { marketHomePath } from "@/domain/markets";
import { publicMetadata } from "@/domain/seo";

export async function generateMetadata({ params }: PageProps<"/[country]">): Promise<Metadata> {
  const { country } = await params;
  const path = marketHomePath(country);
  if (path === "/") notFound();
  const [market, categories] = await Promise.all([requireMarket(country), getMarketCategories(country)]);
  const selection = categories.map(({ name }) => name).join(", ");
  return publicMetadata({
    title: `Sélection de produits – ${market.name}`,
    description: selection ? `Découvrez la sélection DailyShop Africa pour ${market.name}. ${selection}. Consultez les nouveautés et les fiches produit.`
      : `Découvrez les produits et nouveautés de DailyShop Africa pour ${market.name}.`,
    path,
    locale: market.locale,
    images: [{ src: "/images/hero.webp", alt: "La sélection DailyShop Africa", kind: "IMAGE" }],
  });
}

export default async function Home({ params }: PageProps<"/[country]">) {
  const { country } = await params;
  if (marketHomePath(country) === "/") notFound();
  const [market, categories, { popular, arrivals }] = await Promise.all([
    requireMarket(country), getMarketCategories(country), getHomeListings(country),
  ]);
  return <StoreHome market={market} categories={categories} popular={popular} arrivals={arrivals} />;
}
