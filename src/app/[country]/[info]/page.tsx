import type { Metadata } from "next";
import { getInfoTitle, StoreInfo } from "@/components/storefront/store-info";
import { requireMarket } from "@/data/storefront";
import { noIndex } from "@/domain/seo";

export async function generateMetadata({ params }: PageProps<"/[country]/[info]">): Promise<Metadata> {
  const { country, info } = await params;
  return { title: await getInfoTitle(info), alternates: { canonical: `/${country}/${info}` }, robots: noIndex };
}

export default async function InfoPage({ params }: PageProps<"/[country]/[info]">) {
  const { country, info } = await params;
  return <StoreInfo info={info} market={await requireMarket(country)} />;
}
