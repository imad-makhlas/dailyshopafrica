import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import {
  campaignSchema, catalogPageSize, filterListings, listCategories, normalizeSearch, searchTerms, sortCategories,
  type CatalogFilters, type Listing,
} from "@/domain/catalog";
import { demoMarket, type Market } from "@/domain/markets";
import { getDb, usesMongo } from "@/data/db";
import { demoCampaigns, demoListings } from "@/data/demo";

const listingInclude = {
  product: { include: { category: true } },
  landingPage: { select: { slug: true, published: true } },
} satisfies Prisma.OfferInclude;

function visibleOffer(marketCode: string): Prisma.OfferWhereInput {
  return { marketCode, active: true, product: { published: true }, market: { active: true }, provider: { enabled: true } };
}

function toListing(row: Prisma.OfferGetPayload<{ include: typeof listingInclude }>): Listing {
  return {
    product: row.product,
    category: row.product.category,
    price: row.price,
    popular: row.popular,
    isNew: row.isNew,
    campaignSlug: row.landingPage?.published ? row.landingPage.slug : undefined,
    offer: { id: row.id, provider: row.providerKey, externalId: row.externalId },
  };
}

export const getMarkets = cache(async (): Promise<Market[]> => {
  if (!usesMongo()) return [demoMarket];
  return getDb().market.findMany({ where: { active: true }, orderBy: { name: "asc" } });
});

export const requireMarket = cache(async (code: string) => {
  const market = (await getMarkets()).find((entry) => entry.code === code);
  if (!market) notFound();
  return market;
});

const offerPosition: Prisma.OfferOrderByWithRelationInput[] = [{ position: "asc" }, { productSlug: "asc" }];

export const getMarketCategories = cache(async (code: string) => {
  if (!usesMongo()) return listCategories(code === demoMarket.code ? demoListings : []);
  return sortCategories(await getDb().category.findMany({
    where: { products: { some: { published: true, offers: { some: visibleOffer(code) } } } },
  }));
});

export const getHomeListings = cache(async (code: string) => {
  if (!usesMongo()) {
    const listings = code === demoMarket.code ? demoListings : [];
    return { popular: listings.filter((listing) => listing.popular).slice(0, 4), arrivals: listings.filter((listing) => listing.isNew).slice(0, 4) };
  }
  const db = getDb();
  const options = { include: listingInclude, orderBy: offerPosition, take: 4 };
  const [popular, arrivals] = await Promise.all([
    db.offer.findMany({ ...options, where: { ...visibleOffer(code), popular: true } }),
    db.offer.findMany({ ...options, where: { ...visibleOffer(code), isNew: true } }),
  ]);
  return { popular: popular.map(toListing), arrivals: arrivals.map(toListing) };
});

export async function getCatalogPage(code: string, filters: CatalogFilters) {
  const skip = (filters.page - 1) * catalogPageSize;
  if (!usesMongo()) {
    const listings = filterListings(code === demoMarket.code ? demoListings : [], filters);
    return { listings: listings.slice(skip, skip + catalogPageSize), total: listings.length };
  }
  const categories = await getMarketCategories(code);
  const where = {
    ...visibleOffer(code),
    product: {
      published: true, ...(filters.category ? { categorySlug: filters.category } : {}),
      AND: searchTerms(filters.q).map((term) => ({
        OR: [
          { searchText: { contains: term } },
          { categorySlug: { in: categories.filter(({ name }) => normalizeSearch(name).includes(term)).map(({ slug }) => slug) } },
        ],
      })),
    },
  } satisfies Prisma.OfferWhereInput;
  const order: Record<CatalogFilters["sort"], Prisma.OfferOrderByWithRelationInput> = {
    featured: { popular: "desc" }, new: { isNew: "desc" }, "price-asc": { price: "asc" }, "price-desc": { price: "desc" },
  };
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.offer.findMany({ where, include: listingInclude, orderBy: [order[filters.sort], ...offerPosition], skip, take: catalogPageSize }),
    db.offer.count({ where }),
  ]);
  return { listings: rows.map(toListing), total };
}

export const getListing = cache(async (code: string, slug: string) => {
  if (!usesMongo()) return code === demoMarket.code ? demoListings.find(({ product }) => product.slug === slug) : undefined;
  const row = await getDb().offer.findFirst({ where: { ...visibleOffer(code), productSlug: slug }, include: listingInclude });
  return row ? toListing(row) : undefined;
});

export const getCampaign = cache(async (code: string, slug: string) => {
  if (!usesMongo()) {
    const listing = code === demoMarket.code && demoListings.find((entry) => entry.campaignSlug === slug);
    const campaign = demoCampaigns[slug];
    return listing && campaign ? { listing, campaign } : undefined;
  }
  const row = await getDb().landingPage.findFirst({
    where: { marketCode: code, slug, published: true, offer: visibleOffer(code) },
    include: { offer: { include: listingInclude } },
  });
  if (!row) return;
  const config = campaignSchema.safeParse(row.config);
  return config.success ? { listing: toListing(row.offer), campaign: config.data } : undefined;
});
