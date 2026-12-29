import { connection } from "next/server";
import { StoreFooter, StoreHeader } from "@/components/storefront/chrome";
import { getMarketCategories, requireMarket } from "@/data/storefront";

export default async function MarketLayout({ children, params }: LayoutProps<"/[country]">) {
  await connection();
  const { country } = await params;
  const [market, categories] = await Promise.all([requireMarket(country), getMarketCategories(country)]);
  return <>
    <StoreHeader market={market} categories={categories} />
    <main id="contenu">{children}</main>
    <StoreFooter market={market} />
  </>;
}
