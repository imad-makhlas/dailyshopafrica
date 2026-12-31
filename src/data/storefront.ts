import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { campaignSchema, catalogPageSize, filterListings, listCategories, type CatalogFilters, type Listing } from "@/domain/catalog";
import { demoMarket, marketHomePath, type Market } from "@/domain/markets";
import { localDemoEnabled, usesD1 } from "./d1";
import { readCampaign, readCatalogCards, readCategories, readHomeListings, readListing, readMarkets, readProductSuggestions, readPublishedCampaigns, readSitemapListings } from "./d1-catalog";
import { demoCampaigns, demoListings } from "./demo";
import { getCatalogLandingDesign } from "./landing-products";

function localListings(code: string) {
  return localDemoEnabled() && code === demoMarket.code ? demoListings : [];
}

export const getMarkets = cache(async (): Promise<Market[]> => {
  if (usesD1()) return readMarkets();
  return localDemoEnabled() ? [demoMarket] : [];
});

export const requireMarket = cache(async (code: string) => {
  const market = (await getMarkets()).find((entry) => entry.code === code);
  if (!market) notFound();
  return market;
});

export const getMarketCategories = cache(async (code?: string) => {
  return usesD1() ? readCategories(code) : listCategories(localListings(code ?? demoMarket.code));
});

export const getStoreCategories = cache(async () => {
  return usesD1() ? readCategories(undefined, true) : getMarketCategories();
});

export const getHomeListings = cache(async (code?: string) => {
  if (usesD1()) {
    const { campaigns, ...home } = await readHomeListings(code);
    const featured = new Map<string, {
      listing: Listing; market: Market; campaignSlug: string; media: Listing["product"]["media"];
    }>();
    for (const { config, campaignSlug, listing, market } of campaigns) {
      if (featured.has(listing.offer.id)) continue;
      const campaign = parseCampaignConfig(config);
      if (campaign.success) {
        featured.set(listing.offer.id, { listing, market, campaignSlug, media: campaign.data.media ?? [] });
      }
    }
    return { ...home, campaigns: [...featured.values()] };
  }
  const listings = localListings(code ?? demoMarket.code).map((listing) => ({ listing, market: demoMarket }));
  return {
    arrivals: listings.filter(({ listing }) => listing.isNew).slice(0, 4),
    selection: listings.sort((a, b) => Number(b.listing.popular) - Number(a.listing.popular)
      || Number(b.listing.isNew) - Number(a.listing.isNew)).slice(0, catalogPageSize),
    campaigns: listings.flatMap(({ listing, market }) => {
      const campaignSlug = listing.campaignSlug;
      return campaignSlug && demoCampaigns[campaignSlug] ? [{
        listing, market, campaignSlug, media: demoCampaigns[campaignSlug].media ?? [],
      }] : [];
    }),
  };
});

export const getListing = cache(async (code: string, slug: string) => {
  return usesD1() ? readListing(code, slug) : localListings(code).find(({ product }) => product.slug === slug);
});

export async function getCatalogCards(filters: CatalogFilters, code?: string) {
  if (usesD1()) return readCatalogCards(filters, code);
  return filterListings(localListings(code ?? demoMarket.code), filters).map(({ product, price, previousPrice, isNew, category }) => ({
    slug: product.slug, name: product.name, categoryName: category.name, price, previousPrice: previousPrice ?? null, isNew: Number(isNew),
    image: product.media.find(({ kind }) => kind === "IMAGE")?.src ?? null,
    code: demoMarket.code, marketName: demoMarket.name, locale: demoMarket.locale, currency: demoMarket.currency,
  }));
}

function parseCampaignConfig(config: string) {
  return publicCampaignSchema.safeParse(JSON.parse(config));
}

const publicCampaignSchema = campaignSchema.refine(campaign => !campaign.preview || campaign.preview.published === true);

export const getPublishedCampaignSlug = cache(async (code: string, listing: Listing) => {
  if (!usesD1()) {
    const slug = listing.campaignSlug;
    return localDemoEnabled() && slug && demoCampaigns[slug] ? slug : undefined;
  }
  const campaigns = await readPublishedCampaigns(code, listing.offer.id, listing.product.slug);
  const campaign = campaigns.find(({ config }) => parseCampaignConfig(config).success);
  if (campaign) return campaign.slug;
  if (getCatalogLandingDesign(code, listing.product.slug)) return listing.product.slug;
});

export async function getSitemapPaths() {
  if (!usesD1()) return [];
  const paths = new Set<string>(["/", "/products"]);
  const products = new Map<string, string>();
  for (const { marketCode, productSlug, categorySlug, campaignSlug, config } of await readSitemapListings()) {
    const base = `/${marketCode}`;
    const productPath = `${base}/products/${encodeURIComponent(productSlug)}`;
    paths.add(marketHomePath(marketCode));
    paths.add(`${base}/products`);
    paths.add(`${base}/categories/${encodeURIComponent(categorySlug)}`);
    const campaignPath = campaignSlug && config && parseCampaignConfig(config).success
      ? `${base}/landing/${encodeURIComponent(campaignSlug)}` : undefined;
    const selected = products.get(productPath);
    if (!selected || (selected === productPath && campaignPath)) products.set(productPath, campaignPath ?? productPath);
  }
  for (const [productPath, chosen] of products) {
    if (productPath !== chosen) continue;
    const [, code, , slug] = productPath.split("/");
    if (getCatalogLandingDesign(code, decodeURIComponent(slug))) products.set(productPath, `/${code}/landing/${slug}`);
  }
  return [...paths, ...products.values()];
}

export async function getProductSuggestions(code: string, productSlug: string, categorySlug: string) {
  if (usesD1()) return readProductSuggestions(code, productSlug, categorySlug);
  return localListings(code).filter(({ product }) => product.slug !== productSlug)
    .sort((a, b) => Number(b.isNew) - Number(a.isNew)
      || Number(b.product.categorySlug === categorySlug) - Number(a.product.categorySlug === categorySlug))
    .slice(0, 4);
}

export const getCampaign = cache(async (code: string, slug: string) => {
  if (!usesD1()) {
    const listing = localListings(code).find((entry) => entry.campaignSlug === slug);
    const campaign = demoCampaigns[slug];
    return listing && campaign ? { listing, campaign } : undefined;
  }
  const result = await readCampaign(code, slug);
  if (!result) return;
  const config = publicCampaignSchema.safeParse(result.config);
  return config.success ? { listing: result.listing, campaign: config.data } : undefined;
});
