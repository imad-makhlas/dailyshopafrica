import type { Metadata, Viewport } from "next";
import { notFound, redirect } from "next/navigation";
import { ProductPresentation } from "@/components/storefront/product-presentation";
import { getListing, getPublishedCampaignSlug, requireMarket } from "@/data/storefront";
import { readAttribution } from "@/domain/order";
import { publicMetadata } from "@/domain/seo";

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#143f34" };

export async function generateMetadata({ params }: PageProps<"/[country]/products/[slug]">): Promise<Metadata> {
  const { country, slug } = await params;
  const [market, listing] = await Promise.all([requireMarket(country), getListing(country, slug)]);
  if (!listing) notFound();
  const campaignSlug = await getPublishedCampaignSlug(country, listing);
  return publicMetadata({
    title: listing.product.name, description: listing.product.description, locale: market.locale, images: listing.product.media,
    path: campaignSlug ? `/${country}/landing/${encodeURIComponent(campaignSlug)}` : `/${country}/products/${slug}`,
  });
}

export default async function ProductPage({ params, searchParams }: PageProps<"/[country]/products/[slug]">) {
  const { country, slug } = await params;
  const [market, listing, query] = await Promise.all([requireMarket(country), getListing(country, slug), searchParams]);
  if (!listing) notFound();
  const campaignSlug = await getPublishedCampaignSlug(country, listing);
  if (campaignSlug) {
    const forwarded = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      for (const entry of Array.isArray(value) ? value : [value]) {
        if (entry !== undefined) forwarded.append(key, entry);
      }
    }
    const search = forwarded.toString();
    redirect(`/${country}/landing/${encodeURIComponent(campaignSlug)}${search ? `?${search}` : ""}`);
  }
  return <ProductPresentation listing={listing} market={market} path={`/${country}/products/${slug}`} attribution={readAttribution((key) => query[key])} />;
}
