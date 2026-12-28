import "server-only";
import { catalogPageSize, searchTerms, sortCategories, type CatalogFilters, type Category, type Listing, type Media, type ProviderKey } from "@/domain/catalog";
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
  o.id, o.price, o.popular, o.isNew, o.providerKey, o.externalId,
  p.slug, p.name, p.description, p.features, p.media,
  c.slug AS categorySlug, c.name AS categoryName, c.image AS categoryImage
`;
const position = "o.position, o.productSlug";
const allSearchTermsMatch = `NOT EXISTS (
  SELECT 1 FROM json_each(?) AS term
  WHERE instr(p.searchText, term.value) = 0 AND instr(c.searchName, term.value) = 0
)`;

type ListingRow = {
  id: string; price: number; popular: number; isNew: number; providerKey: ProviderKey; externalId: string;
  slug: string; name: string; description: string; features: string; media: string;
  categorySlug: string; categoryName: string; categoryImage: string;
};

function toListing(row: ListingRow): Listing {
  return {
    product: {
      slug: row.slug, name: row.name, description: row.description, categorySlug: row.categorySlug,
      features: JSON.parse(row.features) as string[], media: JSON.parse(row.media) as Media[],
    },
    category: { slug: row.categorySlug, name: row.categoryName, image: row.categoryImage },
    price: row.price, popular: Boolean(row.popular), isNew: Boolean(row.isNew),
    offer: { id: row.id, provider: row.providerKey, externalId: row.externalId },
  };
}

export async function readMarkets() {
  const { results } = await getD1().prepare(
    "SELECT code, name, locale, currency, delivery FROM markets WHERE active = 1 ORDER BY name",
  ).all<Market>();
  return results;
}

export async function readCategories(code: string) {
  const { results } = await getD1().prepare(`
    SELECT DISTINCT c.slug, c.name, c.image
    ${availableOffers} WHERE o.marketCode = ? AND o.active = 1
  `).bind(code).all<Category>();
  return sortCategories(results);
}

export async function readHomeListings(code: string) {
  const db = getD1();
  const [popular, arrivals] = await db.batch<ListingRow>(["popular", "isNew"].map((flag) => db.prepare(`
    SELECT ${listingFields} ${availableOffers}
    WHERE o.marketCode = ? AND o.active = 1 AND o.${flag} = 1
    ORDER BY ${position} LIMIT 4
  `).bind(code)));
  return { popular: popular.results.map(toListing), arrivals: arrivals.results.map(toListing) };
}

export async function readCatalogPage(code: string, filters: CatalogFilters) {
  const db = getD1();
  const order = { featured: "o.popular DESC", new: "o.isNew DESC", "price-asc": "o.price ASC", "price-desc": "o.price DESC" };
  const terms = searchTerms(filters.q);
  const conditions = ["o.marketCode = ?", "o.active = 1"];
  const params: string[] = [code];
  if (filters.category) {
    conditions.push("p.categorySlug = ?");
    params.push(filters.category);
  }
  if (terms.length) {
    conditions.push(allSearchTermsMatch);
    params.push(JSON.stringify(terms));
  }
  const where = conditions.join(" AND ");
  const [page, count] = await db.batch<ListingRow | { total: number }>([
    db.prepare(`
      SELECT ${listingFields} ${availableOffers} WHERE ${where}
      ORDER BY ${order[filters.sort]}, ${position} LIMIT ? OFFSET ?
    `).bind(...params, catalogPageSize, (filters.page - 1) * catalogPageSize),
    db.prepare(`SELECT COUNT(*) AS total ${availableOffers} WHERE ${where}`).bind(...params),
  ]);
  return {
    listings: (page.results as ListingRow[]).map(toListing),
    total: (count.results[0] as { total: number }).total,
  };
}

export async function readListing(code: string, slug: string) {
  const row = await getD1().prepare(`
    SELECT ${listingFields} ${availableOffers}
    WHERE o.marketCode = ? AND o.active = 1 AND o.productSlug = ?
  `).bind(code, slug).first<ListingRow>();
  return row ? toListing(row) : undefined;
}

export async function readInternationalCatalog({ page, q, sort }: CatalogFilters, country?: string) {
  const db = getD1();
  const terms = searchTerms(q);
  const conditions = ["o.active = 1"];
  const params: string[] = [];
  if (country) {
    conditions.push("o.marketCode = ?");
    params.push(country);
  }
  if (terms.length) {
    conditions.push(allSearchTermsMatch);
    params.push(JSON.stringify(terms));
  }
  const where = conditions.join(" AND ");
  const order = sort === "new" ? "o.isNew DESC" : "o.popular DESC, o.isNew DESC";
  type InternationalRow = ListingRow & Omit<Market, "name"> & { marketName: string };
  const [listings, count] = await db.batch<InternationalRow | { total: number }>([
    db.prepare(`
      SELECT ${listingFields}, m.code, m.name AS marketName, m.locale, m.currency, m.delivery
      ${availableOffers} WHERE ${where}
      ORDER BY ${order}, o.marketCode, ${position} LIMIT ? OFFSET ?
    `).bind(...params, catalogPageSize, (page - 1) * catalogPageSize),
    db.prepare(`SELECT COUNT(*) AS total ${availableOffers} WHERE ${where}`).bind(...params),
  ]);
  return {
    entries: (listings.results as InternationalRow[]).map((row) => ({
      listing: toListing(row),
      market: { code: row.code, name: row.marketName, locale: row.locale, currency: row.currency, delivery: row.delivery },
    })),
    total: (count.results[0] as { total: number }).total,
  };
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
