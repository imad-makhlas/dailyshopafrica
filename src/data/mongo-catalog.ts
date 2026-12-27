import "server-only";
import { MongoServerSelectionError, type Document } from "mongodb";
import { catalogPageSize, normalizeSearch, searchTerms, sortCategories, type CatalogFilters, type Category, type Listing, type Product, type ProviderKey } from "@/domain/catalog";
import type { Market } from "@/domain/markets";
import { getMongoDb } from "./mongo";

type CategoryDocument = Omit<Category, "slug"> & { _id: string };
type CatalogRow = {
  _id: string;
  product: Omit<Product, "slug"> & { _id: string };
  category: CategoryDocument;
  price: number;
  popular: boolean;
  isNew: boolean;
  providerKey: ProviderKey;
  externalId: string;
  campaign?: { slug: string; config: unknown };
};

function toCategory({ _id, name, image }: CategoryDocument): Category {
  return { slug: _id, name, image };
}

function toListing(row: CatalogRow): Listing {
  const { _id, name, description, categorySlug, features, media } = row.product;
  return {
    product: { slug: _id, name, description, categorySlug, features, media },
    category: toCategory(row.category),
    price: row.price,
    popular: row.popular,
    isNew: row.isNew,
    campaignSlug: row.campaign?.slug,
    offer: { id: row._id, provider: row.providerKey, externalId: row.externalId },
  };
}

function join(from: string, localField: string, as: string, match?: Document): Document[] {
  return [
    { $lookup: { from, localField, foreignField: "_id", as, ...(match ? { pipeline: [{ $match: match }] } : {}) } },
    { $unwind: `$${as}` },
  ];
}

function availableOffers(code: string, filter: Document = {}): Document[] {
  return [
    { $match: { marketCode: code, active: true, ...filter } },
    ...join("Market", "marketCode", "market", { active: true }),
    ...join("AffiliateProvider", "providerKey", "provider", { enabled: true }),
    ...join("Product", "productSlug", "product", { published: true }),
    ...join("Category", "product.categorySlug", "category"),
  ];
}

const campaignStages = [
  {
    $lookup: {
      from: "LandingPage", localField: "_id", foreignField: "offerId", as: "campaign",
      pipeline: [{ $match: { published: true } }, { $project: { _id: 0, slug: 1, config: 1, marketCode: 1 } }],
    },
  },
  { $unwind: { path: "$campaign", preserveNullAndEmptyArrays: true } },
];

function offers() {
  return getMongoDb().collection("Offer");
}

export async function readMarkets(): Promise<Market[]> {
  const rows = await getMongoDb().collection<Omit<Market, "code"> & { _id: string; active: boolean }>("Market")
    .find({ active: true }).sort({ name: 1 }).toArray().catch((error: unknown) => {
      if (error instanceof MongoServerSelectionError) {
        const servers = [...(error.reason?.servers.values() ?? [])];
        console.error("dailyshop.mongodb.selection", {
          topology: error.reason?.type,
          servers: servers.map(({ type, error: serverError }) => {
            const cause = serverError?.cause;
            const code = cause instanceof Error && "code" in cause ? cause.code : undefined;
            const detail = cause instanceof Error ? cause.message : "";
            const signals = [
              [/certificate|handshake|\b(?:tls|ssl)\b/i, "tls"],
              [/could not resolve|lookup|\bdns\b|enotfound/i, "dns"],
              [/time.?out|timed out/i, "timeout"],
              [/refused|reset|closed|disconnected/i, "socket"],
              [/blocked|forbidden|not allowed|denied/i, "blocked"],
            ] as const;
            return {
              type,
              error: serverError?.constructor.name,
              cause: cause instanceof Error ? cause.constructor.name : undefined,
              code: typeof code === "number" || (typeof code === "string" && /^[A-Z_]{1,50}$/.test(code)) ? code : undefined,
              signals: signals.filter(([pattern]) => pattern.test(detail)).map(([, label]) => label),
            };
          }),
        });
      }
      throw error;
    });
  return rows.map(({ _id, name, locale, currency, delivery }) => ({ code: _id, name, locale, currency, delivery }));
}

export async function readCategories(code: string) {
  const rows = await offers().aggregate<CategoryDocument>([
    ...availableOffers(code),
    { $group: { _id: "$category._id", name: { $first: "$category.name" }, image: { $first: "$category.image" } } },
  ]).toArray();
  return sortCategories(rows.map(toCategory));
}

const position = { position: 1, productSlug: 1 } as const;

export async function readHomeListings(code: string) {
  const [popular, arrivals] = await Promise.all(["popular", "isNew"].map(async (field) => {
    const rows = await offers().aggregate<CatalogRow>([
      ...availableOffers(code, { [field]: true }), { $sort: position }, { $limit: 4 }, ...campaignStages,
    ]).toArray();
    return rows.map(toListing);
  }));
  return { popular, arrivals };
}

export async function readCatalogPage(code: string, filters: CatalogFilters, categories: Category[]) {
  const terms = searchTerms(filters.q);
  const matches = terms.map((term) => ({
    $or: [
      { "product.searchText": { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") } },
      { "product.categorySlug": { $in: categories.filter(({ name }) => normalizeSearch(name).includes(term)).map(({ slug }) => slug) } },
    ],
  }));
  const order = { featured: { popular: -1 }, new: { isNew: -1 }, "price-asc": { price: 1 }, "price-desc": { price: -1 } } as const;
  const [page] = await offers().aggregate<{ rows: CatalogRow[]; counts: { count: number }[] }>([
    ...availableOffers(code),
    { $match: {
      ...(filters.category ? { "product.categorySlug": filters.category } : {}),
      ...(matches.length ? { $and: matches } : {}),
    } },
    { $facet: {
      rows: [
        { $sort: { ...order[filters.sort], ...position } },
        { $skip: (filters.page - 1) * catalogPageSize },
        { $limit: catalogPageSize },
        ...campaignStages,
      ],
      counts: [{ $count: "count" }],
    } },
  ]).toArray();
  return { listings: (page?.rows ?? []).map(toListing), total: page?.counts[0]?.count ?? 0 };
}

export async function readListing(code: string, productSlug: string) {
  const row = await offers().aggregate<CatalogRow>([
    ...availableOffers(code, { productSlug }), ...campaignStages, { $limit: 1 },
  ]).next();
  return row ? toListing(row) : undefined;
}

export async function readCampaign(code: string, slug: string) {
  const campaign = await getMongoDb().collection<{ offerId: string }>("LandingPage")
    .findOne({ marketCode: code, slug, published: true });
  if (!campaign) return;
  const row = await offers().aggregate<CatalogRow>([
    ...availableOffers(code, { _id: campaign.offerId }), ...campaignStages,
    { $match: { "campaign.slug": slug, "campaign.marketCode": code } }, { $limit: 1 },
  ]).next();
  return row ? { listing: toListing(row), config: row.campaign?.config } : undefined;
}
