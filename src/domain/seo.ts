import type { Metadata } from "next";
import { filtersSchema, type Media } from "./catalog";

export const siteOrigin = "https://dailyshopafrica.store";

export const noIndex = { index: false, follow: true };

export function publicMetadata({ title, description, path, locale, images = [] }: {
  title: string; description: string; path: string; locale: string; images?: Media[];
}): Metadata {
  const socialImages = images.filter(({ kind }) => kind === "IMAGE").slice(0, 4)
    .map(({ src, alt }) => ({ url: new URL(src, siteOrigin).href, alt }));
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      title,
      description,
      url: path,
      siteName: "DailyShop Africa",
      locale: locale.replace("-", "_"),
      images: socialImages,
    },
    twitter: { card: socialImages.length ? "summary_large_image" : "summary", title, description, images: socialImages },
  };
}

export function catalogMetadata(metadata: Parameters<typeof publicMetadata>[0], query: Record<string, unknown>, category?: string): Metadata {
  const filters = filtersSchema.parse({ ...query, category: category ?? query.category });
  const filtered = Boolean(filters.q || filters.maxPrice || (!category && filters.category) || filters.sort !== "featured");
  const path = !filtered && filters.page > 1 ? `${metadata.path}?page=${filters.page}` : metadata.path;
  const title = filters.page > 1 ? `${metadata.title} – page ${filters.page}` : metadata.title;
  const result = publicMetadata({ ...metadata, title, path });
  return filtered ? { ...result, alternates: undefined, robots: noIndex } : result;
}
