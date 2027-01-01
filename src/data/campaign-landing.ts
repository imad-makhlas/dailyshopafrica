import "server-only";
import { cache } from "react";
import { hasAdminSession } from "@/admin/access";
import type { Bundle, Entry, LandingCopy, LandingProduct, Shot, Story } from "@/components/landing/types";
import { landingPalette } from "@/components/landing/theme";
import { campaignSchema, type Campaign, type Listing } from "@/domain/catalog";
import { maxOrderQuantity } from "@/domain/order";
import { formatOfferPrices, marketFlagSource, marketNameInLanguage, type Market } from "@/domain/markets";
import { languageFromLocale, storefrontCopy, type StorefrontLanguage } from "@/domain/storefront-copy";
import { usesD1 } from "./d1";
import { readAdminCampaign } from "./d1-catalog";

const fr: LandingCopy = {
  openMenu: "Ouvrir le menu", closeMenu: "Fermer le menu", product: "Produit", review: "Vérifier ma commande",
  previous: "Image précédente", next: "Image suivante", zoom: "Agrandir l’image", photos: "Photos du produit",
  viewer: "Galerie agrandie", close: "Fermer", choose: "Choisissez votre pack", pricesIn: "Prix en",
  options: "Packs", freeShipping: "Livraison offerte", more: "Voir plus de packs", less: "Voir moins de packs",
  shipping: "Livraison", shippingPending: "À confirmer", free: "Offerte", buy: "Commander", totalWithShipping: "Total avec livraison",
  order: "Votre commande", edit: "Changer de pack", items: "Produits", totalDue: "Total à payer",
  notice: "Cette simulation utilise des données fictives.",
  simulate: "Simuler la commande", complete: "Simulation terminée",
  result: "{units} · {name} · {total} avec livraison.",
  disclaimer: "La simulation est terminée. Les données sont fictives.", back: "Retour au produit",
  footer: ["DailyShop Africa · Aperçu privé"],
};

const en: LandingCopy = {
  openMenu: "Open menu", closeMenu: "Close menu", product: "Product", review: "Review my order",
  previous: "Previous image", next: "Next image", zoom: "Enlarge image", photos: "Product photos",
  viewer: "Expanded gallery", close: "Close", choose: "Choose your pack", pricesIn: "Prices in",
  options: "Packs", freeShipping: "Free shipping", more: "See more packs", less: "See fewer packs",
  shipping: "Shipping", shippingPending: "To be confirmed", free: "Free", buy: "Order now", totalWithShipping: "Total with shipping",
  order: "Your order", edit: "Change pack", items: "Products", totalDue: "Total due",
  notice: "This simulation uses fictional details.",
  simulate: "Simulate order", complete: "Simulation complete",
  result: "{units} · {name} · {total} including shipping.",
  disclaimer: "The simulation is complete. All details are fictional.", back: "Back to product",
  footer: ["DailyShop Africa · Private preview"],
};

const es: LandingCopy = {
  openMenu: "Abrir menú", closeMenu: "Cerrar menú", product: "Producto", review: "Revisar mi pedido",
  previous: "Imagen anterior", next: "Imagen siguiente", zoom: "Ampliar imagen", photos: "Fotos del producto",
  viewer: "Galería ampliada", close: "Cerrar", choose: "Elige tu presentación", pricesIn: "Precios en",
  options: "Presentaciones", freeShipping: "Envío gratis", more: "Ver más packs", less: "Ver menos packs",
  shipping: "Envío", shippingPending: "Por confirmar", free: "Gratis", buy: "Pedir ahora", totalWithShipping: "Total con envío",
  order: "Tu pedido", edit: "Cambiar cantidad", items: "Productos", totalDue: "Total al recibir",
  notice: "Esta simulación utiliza datos ficticios.",
  simulate: "Simular pedido", complete: "Simulación completa",
  result: "{units} · {name} · {total} con envío.",
  disclaimer: "La simulación ha terminado. Todos los datos son ficticios.", back: "Volver al producto",
  footer: ["DailyShop Africa · Vista previa privada"],
};

const labels = {
  fr: { copy: fr, confirmation: "Notre équipe vous appellera pour confirmer la commande", unit: "unité", units: "unités", ingredients: "Ingrédients", specifications: "Caractéristiques", usage: "Mode d’emploi", faq: "Questions fréquentes" },
  en: { copy: en, confirmation: "Our team will call to confirm your order", unit: "unit", units: "units", ingredients: "Ingredients", specifications: "Specifications", usage: "How to use", faq: "Frequently asked questions" },
  es: { copy: es, confirmation: "Confirmamos tu pedido por teléfono", unit: "unidad", units: "unidades", ingredients: "Ingredientes", specifications: "Características", usage: "Modo de uso", faq: "Preguntas frecuentes" },
};

export const getAdminCampaignPreview = cache(async (id: string) => {
  if (!usesD1() || !(await hasAdminSession())) return;
  const row = await readAdminCampaign(id);
  if (!row) return;
  const config = campaignSchema.safeParse(row.config).data;
  if (!config?.preview) return;
  if (![...row.listing.product.media, ...config.media ?? []].some(({ kind }) => kind === "IMAGE")) return { missingImage: true } as const;
  const product = buildCampaignLanding({ id, slug: row.slug, listing: row.listing, market: row.market, config, demo: true });
  return { product };
});

export function buildCampaignLanding({ id, slug, listing, market, config, demo, language = languageFromLocale(market.locale) ?? "en" }: {
  id: string; slug: string; listing: Listing; market: Market; config?: Campaign; demo: boolean;
  language?: StorefrontLanguage;
}): LandingProduct {
  const preview = config?.preview;
  const t = labels[language];
  const copy = storefrontCopy[language];
  const title = config?.title ?? listing.product.name;
  const catalogMedia = listing.product.media;
  const campaignMedia = config?.media ?? [];
  const media = campaignMedia.some(({ kind }) => kind === "IMAGE")
    ? campaignMedia : [...catalogMedia, ...campaignMedia];
  const shots: Shot[] = [...new Map(media.map(item => [item.src, item])).values()]
    .map(item => ({ src: item.src, alt: item.alt || title, kind: item.kind }));
  const images = shots.filter(item => item.kind === "IMAGE");
  const featuredPhoto = catalogMedia.find(({ kind }) => kind === "IMAGE");
  const primary = media.find(({ kind }) => kind === "IMAGE");
  const seed = featuredPhoto?.themeColor ?? primary?.photoColor;
  const overrides = {
    background: config?.background, foreground: config?.foreground, ...config?.theme,
  };
  const story = (name: string, entries: readonly Entry[], index: number): Story | undefined => entries.length
    ? { nav: name, eyebrow: name, heading: { text: name }, entries, photo: images[index] ?? images[0] }
    : undefined;

  function pack(quantity: number, price: number, shipping: number | null): Bundle {
    const units = quantity + " " + (quantity === 1 ? t.unit : t.units);
    return { quantity, price, shipping, units, contents: units, label: units, subtitle: "" };
  }

  // Private preview prices do not constitute a public offer.
  const configured = demo ? preview : undefined;
  const bundles: [Bundle, ...Bundle[]] = [pack(1, listing.price, configured?.shipping ?? null)];
  bundles[0].previousPrice = formatOfferPrices(listing, market).previousPrice;
  if (configured) {
    bundles.push(...[...configured.bundles].sort((a, b) => a.quantity - b.quantity)
      .map(({ quantity, price, shipping }) => pack(quantity, price, shipping)));
  } else {
    for (let units = 2; units <= maxOrderQuantity; units++) {
      bundles.push(pack(units, listing.price * units, null));
    }
  }

  const features = config?.benefits?.length ? config.benefits : listing.product.features;
  const benefits = features.map(feature => {
    const [label, note] = feature.split("|", 2).map(part => part.trim());
    return { icon: "shine" as const, label, note };
  });
  const specifications: Entry[] = [...preview?.specifications ?? []];
  if (!specifications.length) {
    if (config?.details) specifications.push([copy.product.details, config.details]);
    for (const { label, note } of benefits) {
      if (note) specifications.push([label, note]);
    }
  }

  return {
    id,
    slug,
    provider: listing.offer.provider,
    offerId: listing.offer.externalId,
    country: { code: market.code, name: marketNameInLanguage(market, language), flag: `center / cover url("${marketFlagSource(market.code)}")` },
    locale: market.locale,
    contentLanguage: language === languageFromLocale(market.locale) ? market.locale : language,
    currency: market.currency,
    themeColor: "#143f34",
    theme: landingPalette(listing.category.slug, seed, overrides),
    photoTheme: primary && !seed ? { src: primary.src, category: listing.category.slug, overrides } : undefined,
    payment: preview?.payment ?? "",
    banner: preview?.payment || marketNameInLanguage(market, language),
    confirmation: demo ? undefined : t.confirmation,
    title,
    variant: config?.subtitle,
    category: listing.category.name,
    description: config?.intro ?? listing.product.description,
    shots,
    packImage: featuredPhoto?.src ?? primary?.src,
    packPhoto: true,
    benefits: benefits.slice(0, 6).map(item => specifications.some(([label]) => label === item.label)
      ? { ...item, note: undefined } : item),
    benefitsHeading: copy.product.highlights,
    bundles,
    ingredients: story(t.ingredients, preview?.ingredients ?? [], 1),
    specifications: story(t.specifications, specifications, 1),
    usage: story(t.usage, preview?.usage ?? [], 2),
    faq: preview?.faq.length ? { nav: t.faq, heading: { text: t.faq }, entries: preview.faq } : undefined,
    sampleFields: demo
      ? preview?.sampleFields.length ? preview.sampleFields : [[copy.order.name, "—"], [copy.order.phone, "0000000000"], [copy.order.city, "—"]]
      : [],
    copy: {
      ...t.copy,
      ...(!configured && { totalWithShipping: copy.order.total, totalDue: copy.order.total }),
      footer: demo ? t.copy.footer : [`© ${new Date().getFullYear()} DailyShop Africa. ${copy.copyright}`],
      buy: config?.actionLabel ?? t.copy.buy,
    },
  };
}
