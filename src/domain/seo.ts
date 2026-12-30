import type { Metadata } from "next";
import { filtersSchema, type Media } from "./catalog";
import { marketNameInLanguage, type Market } from "./markets";
import type { StorefrontLanguage } from "./storefront-copy";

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

export function catalogMetadata(
  metadata: Parameters<typeof publicMetadata>[0],
  query: Record<string, unknown>,
  { category, pageLabel = "page" }: { category?: string; pageLabel?: string } = {},
): Metadata {
  const filters = filtersSchema.parse({ ...query, category: category ?? query.category });
  const filtered = Boolean(filters.q || filters.maxPrice || (!category && filters.category) || filters.sort !== "featured");
  const path = !filtered && filters.page > 1 ? `${metadata.path}?page=${filters.page}` : metadata.path;
  const title = filters.page > 1 ? `${metadata.title} – ${pageLabel} ${filters.page}` : metadata.title;
  const result = publicMetadata({ ...metadata, title, path });
  return filtered ? { ...result, alternates: undefined, robots: noIndex } : result;
}

export function marketMetadataCopy(market: Market, language: StorefrontLanguage) {
  const name = marketNameInLanguage(market, language);
  const locale = market.locale.startsWith(`${language}-`) ? market.locale : language;
  const copy = {
    fr: {
      homeTitle: `Sélection de produits – ${name}`,
      homeDescription: (selection: string) => selection ? `Découvrez la sélection DailyShop Africa pour ${name}. ${selection}. Consultez les nouveautés et les fiches produit.`
        : `Découvrez les produits et nouveautés de DailyShop Africa pour ${name}.`,
      catalogDescription: `Parcourez le catalogue DailyShop Africa pour ${name}, les nouveautés et les caractéristiques de chaque produit.`,
      categoryDescription: (category: string) => `Explorez la sélection ${category} de DailyShop Africa pour ${name}. Consultez les photos, les caractéristiques et les prix des produits.`,
    },
    en: {
      homeTitle: `Product selection – ${name}`,
      homeDescription: (selection: string) => selection ? `Discover the DailyShop Africa selection for ${name}. ${selection}. See new arrivals and product details.`
        : `Discover products and new arrivals from DailyShop Africa for ${name}.`,
      catalogDescription: `Browse the DailyShop Africa catalog for ${name} and see new arrivals and product details.`,
      categoryDescription: (category: string) => `Explore the DailyShop Africa selection in ${category} for ${name}. See photos, details and local prices.`,
    },
    es: {
      homeTitle: `Selección de productos – ${name}`,
      homeDescription: (selection: string) => selection ? `Descubre la selección de DailyShop Africa para ${name}. ${selection}. Consulta las novedades y las fichas de producto.`
        : `Descubre los productos y las novedades de DailyShop Africa disponibles en ${name}.`,
      catalogDescription: `Explora el catálogo de DailyShop Africa para ${name}. Consulta las novedades, los detalles y los precios locales.`,
      categoryDescription: (category: string) => `Explora la selección de ${category} de DailyShop Africa para ${name}. Consulta las fotos, las características y los precios locales.`,
    },
  };
  return { name, locale, ...copy[language] };
}
