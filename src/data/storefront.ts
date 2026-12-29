import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { campaignSchema, catalogPageSize, filterListings, listCategories, type CatalogFilters, type Listing } from "@/domain/catalog";
import { demoMarket, marketHomePath, type Market } from "@/domain/markets";
import { usesD1 } from "./d1";
import { readCampaign, readCatalogPage, readCategories, readHomeListings, readInternationalCatalog, readListing, readMarkets, readProductSuggestions, readPublishedCampaigns, readSitemapListings } from "./d1-catalog";
import { demoCampaigns, demoListings } from "./demo";

function localListings(code: string) {
  return code === demoMarket.code ? demoListings : [];
}

export const getMarkets = cache(async (): Promise<Market[]> => usesD1() ? readMarkets() : [demoMarket]);

export const requireMarket = cache(async (code: string) => {
  const market = (await getMarkets()).find((entry) => entry.code === code);
  if (!market) notFound();
  return market;
});

export const getMarketCategories = cache(async (code?: string) => {
  return usesD1() ? readCategories(code) : listCategories(localListings(code ?? demoMarket.code));
});

export const getHomeListings = cache(async (code?: string) => {
  if (usesD1()) return readHomeListings(code);
  const listings = localListings(code ?? demoMarket.code).map((listing) => ({ listing, market: demoMarket }));
  return {
    popular: listings.filter(({ listing }) => listing.popular).slice(0, 4),
    arrivals: listings.filter(({ listing }) => listing.isNew).slice(0, 4),
  };
});

export async function getCatalogPage(code: string, filters: CatalogFilters) {
  if (usesD1()) return readCatalogPage(code, filters);
  const skip = (filters.page - 1) * catalogPageSize;
  const listings = filterListings(localListings(code), filters);
  return { listings: listings.slice(skip, skip + catalogPageSize), total: listings.length };
}

export const getListing = cache(async (code: string, slug: string) => {
  return usesD1() ? readListing(code, slug) : localListings(code).find(({ product }) => product.slug === slug);
});

export async function getInternationalCatalog(filters: CatalogFilters) {
  if (usesD1()) return readInternationalCatalog(filters);
  const listings = filterListings(demoListings, filters);
  const start = (filters.page - 1) * catalogPageSize;
  return {
    entries: listings.slice(start, start + catalogPageSize).map((listing) => ({ listing, market: demoMarket })),
    total: listings.length,
  };
}

function parseCampaignConfig(config: string) {
  return campaignSchema.safeParse(JSON.parse(config));
}

export const getPublishedCampaignSlug = cache(async (code: string, listing: Listing) => {
  if (!usesD1()) {
    const slug = listing.campaignSlug;
    return slug && demoCampaigns[slug] ? slug : undefined;
  }
  const campaigns = await readPublishedCampaigns(code, listing.offer.id, listing.product.slug);
  return campaigns.find(({ config }) => parseCampaignConfig(config).success)?.slug;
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
  const config = campaignSchema.safeParse(result.config);
  return config.success ? { listing: result.listing, campaign: config.data } : undefined;
});
