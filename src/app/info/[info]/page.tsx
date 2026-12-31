import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreFooter, StoreHeader } from "@/components/storefront/chrome";
import { getInfoTitle, StoreInfo } from "@/components/storefront/store-info";
import { getStoreCategories } from "@/data/storefront";
import { noIndex } from "@/domain/seo";

export async function generateMetadata({ params }: PageProps<"/info/[info]">): Promise<Metadata> {
  const { info } = await params;
  if (info === "support") notFound();
  return { title: await getInfoTitle(info), alternates: { canonical: `/info/${info}` }, robots: noIndex };
}

export default async function InfoPage({ params }: PageProps<"/info/[info]">) {
  const { info } = await params;
  if (info === "support") notFound();
  const categories = await getStoreCategories();
  return <>
    <StoreHeader categories={categories} />
    <main id="contenu"><StoreInfo info={info} /></main>
    <StoreFooter />
  </>;
}
