import "server-only";
import { catalogPageSize, searchTerms, sortCategories, type CatalogCategory, type CatalogFilters, type Listing, type Media, type ProviderKey } from "@/domain/catalog";
import type { Market } from "@/domain/markets";
import { getD1 } from "./d1";

const availableOffers = `
  FROM offers o
  JOIN markets m ON m.code = o.marketCode AND m.active = 1
  JOIN providers a ON a.key = o.providerKey AND a.enabled = 1
  JOIN products p ON p.slug = o.productSlug AND p.published = 1
  JOIN categories c ON c.slug = p.categorySlug
`;
const listingFields = `
  o.*,
  p.slug, p.name, p.description, p.features, p.media,
  c.slug AS categorySlug, c.name AS categoryName, c.image AS categoryImage
`;
const position = "o.position, o.productSlug";
const allSearchTermsMatch = `NOT EXISTS (
  SELECT 1 FROM json_each(?) AS term
  WHERE instr(p.searchText, term.value) = 0 AND instr(c.searchName, term.value) = 0
)`;

type ListingRow = {
  id: string; price: number; previousPrice?: number | null; popular: number; isNew: number; providerKey: ProviderKey; externalId: string;
  manualFulfillment: number;
  adcomboApi: number; adcomboVariantId: string | null;
  slug: string; name: string; description: string; features: string; media: string;
  categorySlug: string; categoryName: string; categoryImage: string;
};

type InternationalRow = ListingRow & Omit<Market, "name"> & { marketName: string };
const marketFields = "m.code, m.name AS marketName, m.locale, m.currency, m.delivery";

function toListing(row: ListingRow): Listing {
  return {
    product: {
      slug: row.slug, name: row.name, description: row.description, categorySlug: row.categorySlug,
      features: JSON.parse(row.features) as string[], media: JSON.parse(row.media) as Media[],
    },
    category: { slug: row.categorySlug, name: row.categoryName, image: row.categoryImage },
    price: row.price, previousPrice: row.previousPrice ?? undefined, popular: Boolean(row.popular), isNew: Boolean(row.isNew),
    offer: {
      id: row.id, provider: row.providerKey, externalId: row.externalId,
      manualFulfillment: Boolean(row.manualFulfillment),
      adcomboApi: Boolean(row.adcomboApi), adcomboVariantId: row.adcomboVariantId ?? undefined,
    },
  };
}

function toMarketListing({ code, marketName, locale, currency, delivery, ...row }: InternationalRow) {
  return { listing: toListing(row), market: { code, name: marketName, locale, currency, delivery } };
}

export async function readMarkets() {
  const { results } = await getD1().prepare(
    "SELECT code, name, locale, currency, delivery FROM markets WHERE active = 1 ORDER BY name",
  ).all<Market>();
  return results;
}

export async function readCategories(code?: string, includeEmpty = false) {
  const { results } = await getD1().prepare(`
    WITH counts AS (
      SELECT c.slug, COUNT(DISTINCT p.slug) AS productCount
      ${availableOffers} WHERE o.active = 1 ${code ? "AND o.marketCode = ?" : ""}
      GROUP BY c.slug
    )
    SELECT c.slug, c.name, c.image, COALESCE(counts.productCount, 0) AS productCount
    FROM categories c
    ${includeEmpty ? "LEFT JOIN" : "JOIN"} counts ON counts.slug = c.slug
  `).bind(...(code ? [code] : [])).all<CatalogCategory>();
  return sortCategories(results);
}

export async function readHomeListings(code?: string) {
  const db = getD1();
  const query = (newOnly = false) => db.prepare(`
    SELECT ${listingFields}, ${marketFields} ${availableOffers}
    WHERE o.active = 1 ${newOnly ? "AND o.isNew = 1" : ""} ${code ? "AND o.marketCode = ?" : ""}
    ORDER BY ${newOnly ? "" : "o.popular DESC, o.isNew DESC,"} ${position}, o.marketCode LIMIT ?
  `).bind(...(code ? [code] : []), newOnly ? 4 : catalogPageSize);
  const campaigns = db.prepare(`
    SELECT ${listingFields}, ${marketFields}, l.slug AS campaignSlug, l.config
    ${availableOffers}
    JOIN campaigns l ON l.offerId = o.id AND l.marketCode = o.marketCode AND l.published = 1
    WHERE o.active = 1 ${code ? "AND o.marketCode = ?" : ""}
    ORDER BY ${position}, o.marketCode, (l.slug = p.slug) DESC, l.slug
  `).bind(...(code ? [code] : []));
  const [arrivals, selection, featured] = await db.batch<InternationalRow & { campaignSlug: string; config: string }>([
    query(true), query(), campaigns,
  ]);
  return {
    arrivals: arrivals.results.map(toMarketListing),
    selection: selection.results.map(toMarketListing),
    campaigns: featured.results.map(({ campaignSlug, config, ...row }) => ({
      ...toMarketListing(row), campaignSlug, config,
    })),
  };
}

export async function readListing(code: string, slug: string) {
  const row = await getD1().prepare(`
    SELECT ${listingFields} ${availableOffers}
    WHERE o.marketCode = ? AND o.active = 1 AND o.productSlug = ?
  `).bind(code, slug).first<ListingRow>();
  return row ? toListing(row) : undefined;
}

// Keep the complete mobile grid lightweight and omit internal offer and partner data.
export async function readCatalogCards(filters: CatalogFilters, code?: string) {
  const terms = searchTerms(filters.q);
  const conditions = ["o.active = 1"];
  const params: (string | number)[] = [];
  if (code) {
    conditions.push("o.marketCode = ?");
    params.push(code);
  }
  if (filters.category) {
    conditions.push("p.categorySlug = ?");
    params.push(filters.category);
  }
  if (filters.maxPrice) {
    conditions.push("o.price <= ?");
    params.push(filters.maxPrice);
  }
  if (terms.length) {
    conditions.push(allSearchTermsMatch);
    params.push(JSON.stringify(terms));
  }
  const order = {
    featured: code ? "o.popular DESC" : "o.popular DESC, o.isNew DESC",
    new: "o.isNew DESC",
    "price-asc": "m.currency, o.price ASC",
    "price-desc": "m.currency, o.price DESC",
  };
  const { results } = await getD1().prepare(`
    SELECT o.*, p.slug, p.name, c.name AS categoryName,
      m.code, m.name AS marketName, m.locale, m.currency,
      (SELECT json_extract(value, '$.src') FROM json_each(p.media)
       WHERE json_extract(value, '$.kind') = 'IMAGE' ORDER BY key LIMIT 1) AS image
    ${availableOffers} WHERE ${conditions.join(" AND ")}
    ORDER BY ${order[filters.sort]}, o.marketCode, ${position}
  `).bind(...params).all<Pick<InternationalRow, "price" | "previousPrice" | "isNew" | "slug" | "name" | "categoryName" | "code" | "marketName" | "locale" | "currency"> & { image: string | null }>();
  return results.map(({ price, previousPrice, isNew, slug, name, categoryName, code, marketName, locale, currency, image }) => ({
    price, previousPrice: previousPrice ?? null, isNew, slug, name, categoryName, code, marketName, locale, currency, image,
  }));
}

export async function readProductSuggestions(code: string, productSlug: string, categorySlug: string) {
  const { results } = await getD1().prepare(`
    SELECT ${listingFields} ${availableOffers}
    WHERE o.marketCode = ? AND o.active = 1 AND p.slug <> ?
    ORDER BY o.isNew DESC, (p.categorySlug = ?) DESC, ${position}
    LIMIT 4
  `).bind(code, productSlug, categorySlug).all<ListingRow>();
  return results.map(toListing);
}

export async function readPublishedCampaigns(code: string, offerId: string, productSlug: string) {
  const { results } = await getD1().prepare(`
    SELECT slug, config FROM campaigns
    WHERE marketCode = ? AND offerId = ? AND published = 1
    ORDER BY (slug = ?) DESC, slug
  `).bind(code, offerId, productSlug).all<{ slug: string; config: string }>();
  return results;
}

export async function readSitemapListings() {
  const { results } = await getD1().prepare(`
    SELECT o.marketCode, p.slug AS productSlug, p.categorySlug, l.slug AS campaignSlug, l.config
    ${availableOffers}
    LEFT JOIN campaigns l ON l.offerId = o.id AND l.marketCode = o.marketCode AND l.published = 1
    WHERE o.active = 1
    ORDER BY o.marketCode, p.slug, (l.slug = p.slug) DESC, l.slug
  `).all<{ marketCode: string; productSlug: string; categorySlug: string; campaignSlug: string | null; config: string | null }>();
  return results;
}

export async function readCampaign(code: string, slug: string) {
  const row = await getD1().prepare(`
    SELECT ${listingFields}, l.config ${availableOffers}
    JOIN campaigns l ON l.offerId = o.id AND l.published = 1
    WHERE l.marketCode = ? AND l.slug = ? AND o.active = 1
  `).bind(code, slug).first<ListingRow & { config: string }>();
  return row ? { listing: toListing(row), config: JSON.parse(row.config) as unknown } : undefined;
}

export async function readAdminCampaign(id: string) {
  const row = await getD1().prepare(`
    SELECT ${listingFields}, ${marketFields}, l.slug AS campaignSlug, l.config
    FROM campaigns l
    JOIN offers o ON o.id = l.offerId AND o.marketCode = l.marketCode
    JOIN markets m ON m.code = o.marketCode
    JOIN products p ON p.slug = o.productSlug
    JOIN categories c ON c.slug = p.categorySlug
    WHERE l.id = ?
  `).bind(id).first<InternationalRow & { campaignSlug: string; config: string }>();
  return row ? { ...toMarketListing(row), slug: row.campaignSlug, config: JSON.parse(row.config) as unknown } : undefined;
}
