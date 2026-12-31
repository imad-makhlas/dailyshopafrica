import { z } from "zod";
import { campaignPreviewSchema } from "./campaign-preview";
import { themeColorPattern, themeKeys, type ThemeOverrides } from "./product-theme";
import { isProductVideo, legacyProductMediaPattern, productPhotoKeyPattern, productPhotoPrefix } from "./product-photos";

export const providerKeys = ["CODINAFRICA", "ADCOMBO", "CLICKDEALER", "GOOGLE_SHEETS", "REST", "TRACKING_LINK"] as const;
export type ProviderKey = (typeof providerKeys)[number];

export const providerNames = {
  CODINAFRICA: "CODinAfrica",
  ADCOMBO: "AdCombo",
  CLICKDEALER: "ClickDealer",
  GOOGLE_SHEETS: "Google Sheets",
  REST: "API REST",
  TRACKING_LINK: "Lien affilié",
} satisfies Record<ProviderKey, string>;

export function providerDisplayName(key: ProviderKey, label: string) {
  const name = providerNames[key];
  return name?.toLowerCase() === label.toLowerCase() ? name : label;
}

export type Media = { src: string; alt: string; kind: "IMAGE" | "VIDEO"; photoColor?: string; themeColor?: string };
export type Category = { slug: string; name: string; image: string };
export type CatalogCategory = Category & { productCount: number };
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
  previousPrice?: number;
  popular: boolean;
  isNew: boolean;
  campaignSlug?: string;
  offer: {
    id: string; provider: ProviderKey; externalId: string;
    manualFulfillment?: boolean; adcomboApi?: boolean; adcomboVariantId?: string;
  };
};

const homeCategoryOrder = ["maison", "tech", "beaute", "lifestyle"];

export function listCategories(listings: Listing[]) {
  const categories = new Map<string, CatalogCategory>();
  for (const { category } of listings) {
    const count = categories.get(category.slug)?.productCount ?? 0;
    categories.set(category.slug, { ...category, productCount: count + 1 });
  }
  return sortCategories([...categories.values()]);
}

export function sortCategories<T extends Category>(categories: T[]) {
  const positions = new Map(homeCategoryOrder.map((slug, index) => [slug, index]));
  return [...categories]
    .sort((a, b) => (positions.get(a.slug) ?? positions.size) - (positions.get(b.slug) ?? positions.size) || a.name.localeCompare(b.name, "fr"));
}

export const colorSchema = z.string().regex(themeColorPattern);
export function isCampaignVideo(src: string) {
  if (legacyProductMediaPattern.test(src)) return isProductVideo(src);
  const url = URL.parse(src);
  return Boolean(url?.protocol === "https:" && !url.username && !url.password && /\.(mp4|webm)$/i.test(url.pathname));
}
const campaignMediaSchema = z.object({
  src: z.string(), alt: z.string(), kind: z.enum(["IMAGE", "VIDEO"]), photoColor: colorSchema.optional(),
}).refine(({ src, kind }) => kind === "VIDEO" ? isCampaignVideo(src)
  : (legacyProductMediaPattern.test(src) && !isProductVideo(src))
    || (src.startsWith(productPhotoPrefix) && productPhotoKeyPattern.test(src.slice(productPhotoPrefix.length))));
const themeShape = Object.fromEntries(themeKeys.map((key) => [key, colorSchema.optional()])) as Record<
  keyof ThemeOverrides, ReturnType<typeof colorSchema.optional>
>;

export const campaignSchema = z.object({
  layout: z.enum(["EDITORIAL", "FEATURE"]),
  title: z.string().min(1).max(90),
  subtitle: z.string().trim().max(120).optional(),
  intro: z.string().min(1).max(400),
  actionLabel: z.string().min(1).max(45),
  background: colorSchema.optional(),
  foreground: colorSchema.optional(),
  font: z.enum(["SANS", "SERIF"]),
  theme: z.object(themeShape).optional(),
  media: z.array(campaignMediaSchema).max(9).optional(),
  details: z.string().max(1500).optional(),
  benefits: z.array(z.string().max(300)).max(6).optional(),
  mobileOrder: z.enum(["DETAILS", "ORDER"]).optional(),
  motion: z.boolean().optional(),
  preview: campaignPreviewSchema.optional(),
});
export type Campaign = z.infer<typeof campaignSchema>;

export const filtersSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  category: z.string().regex(/^[a-z0-9-]{1,80}$/).catch(""),
  sort: z.enum(["featured", "new", "price-asc", "price-desc"]).catch("featured"),
  maxPrice: z.coerce.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});

export type CatalogFilters = z.infer<typeof filtersSchema>;
export const catalogPageSize = 12;
export const normalizeSearch = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("fr");
export const searchTerms = (query: string) => normalizeSearch(query).split(/\s+/).filter(Boolean);

export function filterListings(listings: Listing[], filters: CatalogFilters) {
  const query = searchTerms(filters.q);
  return listings.filter(({ category, product, price }) => {
    if (filters.maxPrice && price > filters.maxPrice) return false;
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
