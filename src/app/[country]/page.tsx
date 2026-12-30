import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreHome } from "@/components/storefront/store-home";
import { getHomeListings, getMarketCategories, requireMarket } from "@/data/storefront";
import { getStorefrontLanguage } from "@/data/storefront-language";
import { marketHomePath } from "@/domain/markets";
import { marketMetadataCopy, publicMetadata } from "@/domain/seo";

export async function generateMetadata({ params }: PageProps<"/[country]">): Promise<Metadata> {
  const { country } = await params;
  const path = marketHomePath(country);
  if (path === "/") notFound();
  const [market, categories, language] = await Promise.all([requireMarket(country), getMarketCategories(country), getStorefrontLanguage()]);
  const selection = categories.map(({ name }) => name).join(", ");
  const copy = marketMetadataCopy(market, language);
  return publicMetadata({
    title: copy.homeTitle,
    description: copy.homeDescription(selection),
    path,
    locale: copy.locale,
  });
}

export default async function Home({ params }: PageProps<"/[country]">) {
  const { country } = await params;
  if (marketHomePath(country) === "/") notFound();
  const [market, categories, { arrivals, selection, campaigns }] = await Promise.all([
    requireMarket(country), getMarketCategories(country), getHomeListings(country),
  ]);
  return <StoreHome market={market} categories={categories} arrivals={arrivals} selection={selection} campaigns={campaigns} />;
}
