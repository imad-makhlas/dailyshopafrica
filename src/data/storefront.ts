import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { campaignSchema, catalogPageSize, filterListings, listCategories, type CatalogFilters } from "@/domain/catalog";
import { demoMarket, type Market } from "@/domain/markets";
import { usesMongo } from "./mongo";
import { readCampaign, readCatalogPage, readCategories, readHomeListings, readListing, readMarkets } from "./mongo-catalog";
import { demoCampaigns, demoListings } from "./demo";

function localListings(code: string) {
  return code === demoMarket.code ? demoListings : [];
}

export const getMarkets = cache(async (): Promise<Market[]> => usesMongo() ? readMarkets() : [demoMarket]);

export const requireMarket = cache(async (code: string) => {
  const market = (await getMarkets()).find((entry) => entry.code === code);
  if (!market) notFound();
  return market;
});

export const getMarketCategories = cache(async (code: string) => {
  return usesMongo() ? readCategories(code) : listCategories(localListings(code));
});

export const getHomeListings = cache(async (code: string) => {
  if (usesMongo()) return readHomeListings(code);
  const listings = localListings(code);
  return {
    popular: listings.filter(({ popular }) => popular).slice(0, 4),
    arrivals: listings.filter(({ isNew }) => isNew).slice(0, 4),
  };
});

export async function getCatalogPage(code: string, filters: CatalogFilters) {
  if (usesMongo()) return readCatalogPage(code, filters, await getMarketCategories(code));
  const skip = (filters.page - 1) * catalogPageSize;
  const listings = filterListings(localListings(code), filters);
  return { listings: listings.slice(skip, skip + catalogPageSize), total: listings.length };
}

export const getListing = cache(async (code: string, slug: string) => {
  return usesMongo() ? readListing(code, slug) : localListings(code).find(({ product }) => product.slug === slug);
});

export const getCampaign = cache(async (code: string, slug: string) => {
  if (!usesMongo()) {
    const listing = localListings(code).find((entry) => entry.campaignSlug === slug);
    const campaign = demoCampaigns[slug];
    return listing && campaign ? { listing, campaign } : undefined;
  }
  const result = await readCampaign(code, slug);
  if (!result) return;
  const config = campaignSchema.safeParse(result.config);
  return config.success ? { listing: result.listing, campaign: config.data } : undefined;
});
