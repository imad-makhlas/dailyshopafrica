import { connection } from "next/server";
import { StoreFooter, StoreHeader } from "@/components/storefront/chrome";
import { usesMongo } from "@/data/mongo";
import { getMarketCategories, getMarkets, requireMarket } from "@/data/storefront";

export default async function MarketLayout({ children, params }: LayoutProps<"/[country]">) {
  if (usesMongo()) await connection();
  const { country } = await params;
  const [market, markets, categories] = await Promise.all([requireMarket(country), getMarkets(), getMarketCategories(country)]);
  return <>
    <StoreHeader market={market} markets={markets} categories={categories} />
    <main id="contenu">{children}</main>
    <StoreFooter market={market} />
  </>;
}
