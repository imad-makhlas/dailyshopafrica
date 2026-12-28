import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { campaignSchema, catalogPageSize, filterListings, listCategories, type CatalogFilters } from "@/domain/catalog";
import { demoMarket, type Market } from "@/domain/markets";
import { usesD1 } from "./d1";
import { readCampaign, readCatalogPage, readCategories, readHomeListings, readListing, readMarkets } from "./d1-catalog";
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

export const getMarketCategories = cache(async (code: string) => {
  return usesD1() ? readCategories(code) : listCategories(localListings(code));
});

export const getHomeListings = cache(async (code: string) => {
  if (usesD1()) return readHomeListings(code);
  const listings = localListings(code);
  return {
    popular: listings.filter(({ popular }) => popular).slice(0, 4),
    arrivals: listings.filter(({ isNew }) => isNew).slice(0, 4),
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
