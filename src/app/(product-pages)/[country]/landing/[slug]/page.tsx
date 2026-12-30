import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPresentation } from "@/components/storefront/product-presentation";
import { getCampaign, getPublishedCampaignSlug, requireMarket } from "@/data/storefront";
import { readAttribution } from "@/domain/order";
import { noIndex, publicMetadata } from "@/domain/seo";

export async function generateMetadata({ params }: PageProps<"/[country]/landing/[slug]">): Promise<Metadata> {
  const { country, slug } = await params;
  const [market, result] = await Promise.all([requireMarket(country), getCampaign(country, slug)]);
  if (!result) notFound();
  const { campaign, listing } = result;
  const primary = await getPublishedCampaignSlug(country, listing);
  const images = campaign.media?.some(({ kind }) => kind === "IMAGE") ? campaign.media : listing.product.media;
  const metadata = publicMetadata({
    title: campaign.title, description: campaign.intro, locale: market.locale, images,
    path: `/${country}/landing/${slug}`,
  });
  return primary === slug ? metadata : { ...metadata, alternates: undefined, robots: noIndex };
}

export default async function Landing({ params, searchParams }: PageProps<"/[country]/landing/[slug]">) {
  const { country, slug } = await params;
  const [market, result, query] = await Promise.all([requireMarket(country), getCampaign(country, slug), searchParams]);
  if (!result) notFound();
  return <ProductPresentation {...result} market={market} path={`/${country}/landing/${slug}`} attribution={readAttribution((key) => query[key])} />;
}
