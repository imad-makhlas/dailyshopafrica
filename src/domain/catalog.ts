import { z } from "zod";

export const providerKeys = ["CODINAFRICA", "ADCOMBO", "CLICKDEALER", "GOOGLE_SHEETS", "REST", "TRACKING_LINK"] as const;
export type ProviderKey = (typeof providerKeys)[number];

export type Media = { src: string; alt: string; kind: "IMAGE" | "VIDEO" };
export type Category = { slug: string; name: string; image: string };
export type Product = {
  slug: string;
  name: string;
  description: string;
  categorySlug: string;
  features: string[];
  media: Media[];
};
export type Listing = {
  product: Product;
  category: Category;
  price: number;
  popular: boolean;
  isNew: boolean;
  campaignSlug?: string;
  offer: { id: string; provider: ProviderKey; externalId: string };
};

const homeCategoryOrder = ["maison", "tech", "beaute", "lifestyle"];

export function listCategories(listings: Listing[]) {
  return sortCategories([...new Map(listings.map(({ category }) => [category.slug, category])).values()]);
}

export function sortCategories(categories: Category[]) {
  const positions = new Map(homeCategoryOrder.map((slug, index) => [slug, index]));
  return [...categories]
    .sort((a, b) => (positions.get(a.slug) ?? positions.size) - (positions.get(b.slug) ?? positions.size) || a.name.localeCompare(b.name, "fr"));
}

export const campaignSchema = z.object({
  layout: z.enum(["EDITORIAL", "FEATURE"]),
  title: z.string().min(1).max(90),
  intro: z.string().min(1).max(400),
  actionLabel: z.string().min(1).max(45),
  background: z.string().regex(/^#[0-9a-f]{6}$/i),
  foreground: z.string().regex(/^#[0-9a-f]{6}$/i),
  font: z.enum(["SANS", "SERIF"]),
});
export type Campaign = z.infer<typeof campaignSchema>;

export const filtersSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  category: z.string().regex(/^[a-z0-9-]{1,80}$/).catch(""),
  sort: z.enum(["featured", "new", "price-asc", "price-desc"]).catch("featured"),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});

export type CatalogFilters = z.infer<typeof filtersSchema>;
export const catalogPageSize = 12;
export const normalizeSearch = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("fr");
export const searchTerms = (query: string) => normalizeSearch(query).split(/\s+/).filter(Boolean);

export function filterListings(listings: Listing[], filters: CatalogFilters) {
  const query = searchTerms(filters.q);
  return listings.filter(({ category, product }) => {
    const context = normalizeSearch(`${product.name} ${category.name} ${product.description}`);
    return (!filters.category || category.slug === filters.category) && query.every((term) => context.includes(term));
  }).sort((a, b) => {
    switch (filters.sort) {
      case "new": return Number(b.isNew) - Number(a.isNew);
      case "price-asc": return a.price - b.price;
      case "price-desc": return b.price - a.price;
      default: return Number(b.popular) - Number(a.popular);
    }
  });
}
