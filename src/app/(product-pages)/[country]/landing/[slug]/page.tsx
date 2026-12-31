import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MasterLanding } from "@/components/landing/master-landing";
import { productName } from "@/components/landing/types";
import { getLandingPreview } from "@/data/landing-products";
import { ProductPresentation } from "@/components/storefront/product-presentation";
import { getCampaign, getPublishedCampaignSlug, requireMarket } from "@/data/storefront";
import { readAttribution } from "@/domain/order";
import { noIndex, publicMetadata } from "@/domain/seo";

export async function generateViewport({ params }: PageProps<"/[country]/landing/[slug]">): Promise<Viewport> {
  const { country, slug } = await params;
  const preview = getLandingPreview(country, slug);
  return preview ? { viewportFit: "cover", themeColor: preview.themeColor } : {};
}

export async function generateMetadata({ params }: PageProps<"/[country]/landing/[slug]">): Promise<Metadata> {
  const { country, slug } = await params;
  const preview = getLandingPreview(country, slug);
  if (preview) return {
    title: { absolute: `${productName(preview)} · DailyShop ${preview.country.name}` },
    description: preview.description,
    robots: noIndex,
  };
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
  const preview = getLandingPreview(country, slug);
  if (preview) return <MasterLanding key={preview.id} product={preview} />;
  const [market, result, query] = await Promise.all([requireMarket(country), getCampaign(country, slug), searchParams]);
  if (!result) notFound();
  return <ProductPresentation {...result} market={market} path={`/${country}/landing/${slug}`} attribution={readAttribution((key) => query[key])} />;
}
