import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { MasterLanding } from "@/components/landing/master-landing";
import { productName } from "@/components/landing/types";
import { DesktopStoreFooter } from "@/components/storefront/chrome";
import { ProductPresentation } from "@/components/storefront/product-presentation";
import { getBundleLanding, getLandingProduct } from "@/data/landing-products";
import { getCampaign, getListing, getPublishedCampaignSlug, requireMarket } from "@/data/storefront";
import { readAttribution } from "@/domain/order";
import { noIndex, publicMetadata } from "@/domain/seo";
import { languageFromLocale, storefrontCopy } from "@/domain/storefront-copy";
import { checkoutPreviewEnabled } from "@/integrations/checkout-mode";

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#143f34" };

const resolveLanding = cache(async (country: string, slug: string) => {
  const campaign = await getCampaign(country, slug);
  const preview = getLandingProduct(country, slug);
  if (!campaign && !preview) notFound();
  const listing = campaign?.listing ?? await getListing(country, slug);
  if (listing) {
    const design = preview && listing.product.slug === slug ? getBundleLanding(await requireMarket(country), listing) : undefined;
    return { kind: "catalog", listing, design, campaign: campaign?.campaign } as const;
  }
  if (preview && await checkoutPreviewEnabled()) return { kind: "preview", preview } as const;
  notFound();
});

export async function generateMetadata({ params }: PageProps<"/[country]/landing/[slug]">): Promise<Metadata> {
  const { country, slug } = await params;
  const result = await resolveLanding(country, slug);
  if (result.kind === "preview") return {
    title: { absolute: `${productName(result.preview)} · DailyShop ${result.preview.country.name}` },
    description: result.preview.description,
    robots: noIndex,
  };
  const { campaign, listing, design } = result;
  const market = await requireMarket(country);
  const primary = await getPublishedCampaignSlug(country, listing);
  const images = design
    ? design.shots.filter(({ kind }) => kind !== "VIDEO").map(shot => ({ src: shot.src, alt: shot.alt, kind: "IMAGE" as const }))
    : campaign?.media?.some(({ kind }) => kind === "IMAGE") ? campaign.media : listing.product.media;
  const metadata = publicMetadata({
    title: [design?.title ?? campaign?.title ?? listing.product.name, design?.variant ?? campaign?.subtitle].filter(Boolean).join(" "),
    description: design?.description ?? campaign?.intro ?? listing.product.description,
    locale: market.locale,
    images,
    path: `/${country}/landing/${slug}`,
  });
  return primary === slug ? metadata : { ...metadata, alternates: undefined, robots: noIndex };
}

export default async function Landing({ params, searchParams }: PageProps<"/[country]/landing/[slug]">) {
  const { country, slug } = await params;
  const result = await resolveLanding(country, slug);
  if (result.kind === "preview") {
    const copy = storefrontCopy[languageFromLocale(result.preview.locale) ?? "fr"];
    return <MasterLanding key={result.preview.id} product={result.preview} marketLocale={result.preview.locale}
      desktopFooter={<DesktopStoreFooter copy={copy} />} />;
  }
  const [market, query] = await Promise.all([requireMarket(country), searchParams]);
  const attribution = readAttribution(key => query[key]);
  return <ProductPresentation listing={result.listing} campaign={result.campaign} design={result.design}
    market={market} path={`/${country}/landing/${slug}`} attribution={attribution} />;
}
