import "server-only";
import { cache } from "react";
import { hasAdminSession } from "@/admin/access";
import type { Bundle, Entry, LandingCopy, LandingProduct, Shot, Story } from "@/components/landing/types";
import { campaignSchema } from "@/domain/catalog";
import { marketFlagSource, marketNameInLanguage } from "@/domain/markets";
import { productPalette, readableText } from "@/domain/product-theme";
import { languageFromLocale } from "@/domain/storefront-copy";
import { usesD1 } from "./d1";
import { readAdminCampaign } from "./d1-catalog";

const fr: LandingCopy = {
  openMenu: "Ouvrir le menu", closeMenu: "Fermer le menu", product: "Produit", review: "Vérifier ma commande",
  previous: "Image précédente", next: "Image suivante", zoom: "Agrandir l’image", photos: "Photos du produit",
  viewer: "Galerie agrandie", close: "Fermer", choose: "Choisissez votre pack", pricesIn: "Prix en",
  options: "Packs", freeShipping: "Livraison offerte", more: "Voir plus de packs", less: "Voir moins de packs",
  shipping: "Livraison", free: "Offerte", buy: "Commander", totalWithShipping: "Total avec livraison",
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
  shipping: "Shipping", free: "Free", buy: "Order now", totalWithShipping: "Total with shipping",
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
  shipping: "Envío", free: "Gratis", buy: "Pedir ahora", totalWithShipping: "Total con envío",
  order: "Tu pedido", edit: "Cambiar cantidad", items: "Productos", totalDue: "Total al recibir",
  notice: "Esta simulación utiliza datos ficticios.",
  simulate: "Simular pedido", complete: "Simulación completa",
  result: "{units} · {name} · {total} con envío.",
  disclaimer: "La simulación ha terminado. Todos los datos son ficticios.", back: "Volver al producto",
  footer: ["DailyShop Africa · Vista previa privada"],
};

const labels = {
  fr: { copy: fr, unit: "unité", units: "unités", ingredients: "Ingrédients", specifications: "Caractéristiques", usage: "Mode d’emploi", faq: "Questions fréquentes" },
  en: { copy: en, unit: "unit", units: "units", ingredients: "Ingredients", specifications: "Specifications", usage: "How to use", faq: "Frequently asked questions" },
  es: { copy: es, unit: "unidad", units: "unidades", ingredients: "Ingredientes", specifications: "Características", usage: "Modo de uso", faq: "Preguntas frecuentes" },
};

export const getAdminCampaignPreview = cache(async (id: string) => {
  if (!usesD1() || !(await hasAdminSession())) return;
  const row = await readAdminCampaign(id);
  if (!row) return;
  const { listing, market, slug } = row;
  const config = campaignSchema.safeParse(row.config).data;
  const preview = config?.preview;
  if (!config || !preview) return;

  const language = languageFromLocale(market.locale) ?? "en";
  const t = labels[language];
  const productImages = listing.product.media.filter(item => item.kind === "IMAGE");
  const campaignImages = config.media?.filter(item => item.kind === "IMAGE") ?? [];
  const [primary, ...otherImages] = campaignImages.length ? campaignImages : productImages;
  if (!primary) return { missingImage: true } as const;
  const makeShot = (item: typeof primary): Shot => ({ src: item.src, alt: item.alt || config.title });
  const shots = [makeShot(primary), ...otherImages.map(makeShot)] as [Shot, ...Shot[]];
  const featuredPhoto = productImages[0];
  const seed = featuredPhoto?.themeColor ?? primary.photoColor ?? featuredPhoto?.photoColor;
  const palette = productPalette(listing.category.slug, seed, config.theme);
  const story = (name: string, entries: readonly Entry[], index: number): Story | undefined => entries.length
    ? { nav: name, eyebrow: name, heading: { text: name }, entries, photo: shots[index] ?? shots[0] }
    : undefined;

  function pack(quantity: number, price: number, shipping: number): Bundle {
    const units = quantity + " " + (quantity === 1 ? t.unit : t.units);
    return { quantity, price, shipping, units, contents: units, label: units, subtitle: "" };
  }

  const product: LandingProduct = {
    id,
    slug,
    provider: listing.offer.provider,
    offerId: listing.offer.externalId,
    country: { code: market.code, name: marketNameInLanguage(market, language), flag: `center / cover url("${marketFlagSource(market.code)}")` },
    locale: market.locale,
    currency: market.currency,
    themeColor: "#143f34",
    theme: {
      paper: palette.background,
      ink: palette.foreground,
      muted: palette.foreground,
      tint: palette.surface,
      line: palette.border,
      accent: readableText(palette.background, palette.accent),
      brandDot: palette.accent,
      button: palette.button,
      buttonText: palette.buttonText,
      hover: palette.hover,
      hoverText: palette.hoverText,
      sticky: palette.background,
    },
    payment: preview.payment,
    banner: preview.payment,
    title: config.title,
    variant: config.subtitle,
    category: listing.category.name,
    description: config.intro,
    shots,
    packImage: featuredPhoto?.src ?? primary.src,
    packPhoto: true,
    benefits: (config.benefits?.length ? config.benefits : listing.product.features).slice(0, 6)
      .map(label => ({ icon: "shine", label })),
    bundles: [pack(1, listing.price, preview.shipping), ...[...preview.bundles].sort((a, b) => a.quantity - b.quantity)
      .map(({ quantity, price, shipping }) => pack(quantity, price, shipping))],
    ingredients: story(t.ingredients, preview.ingredients, 1),
    specifications: story(t.specifications, preview.specifications, 1),
    usage: story(t.usage, preview.usage, 2),
    faq: preview.faq.length ? { nav: t.faq, heading: { text: t.faq }, entries: preview.faq } : undefined,
    sampleFields: preview.sampleFields,
    copy: { ...t.copy, buy: config.actionLabel },
  };
  return { product };
});
