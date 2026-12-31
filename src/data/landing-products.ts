import "server-only";
import type { LandingProduct } from "@/components/landing/types";
import type { Listing } from "@/domain/catalog";
import { currencyFractionDigits, type Market } from "@/domain/markets";
import { storefrontCopy } from "@/domain/storefront-copy";

const assets = "/landing/dailyshop-v2";
const glowyCare: LandingProduct = {
  id: "CO-001",
  slug: "glowy-care-serum",
  provider: "ADCOMBO",
  offerId: "40542",
  country: {
    code: "co",
    name: "Colombia",
    flag: "linear-gradient(#ffcd00 50%, #153f99 50% 75%, #cf2430 75%)",
  },
  locale: "es-CO",
  currency: "COP",
  currencySymbol: "$",
  themeColor: "#143f34",
  theme: {
    forest: "#103f34", ink: "#172f29", muted: "#596660", line: "#e0e5e0",
    accent: "#a74556", tint: "#fff4f2", border: "#d7828d", brandDot: "#d98390",
    paper: "#fffefc", selected: "#f3f8f5", free: "#e6f2ea", hover: "#226351",
  },
  payment: "Pago contra entrega",
  banner: "Pago contra entrega en Colombia",
  confirmation: "Confirmamos tu pedido por teléfono",
  title: "Glowy Care",
  variant: "Serum",
  category: "Cuidado facial · 30 ml",
  categoryIcon: "flower",
  description: "Sérum facial 3 en 1 con ácido hialurónico, niacinamida y pantenol para tu rutina diaria.",
  shots: [
    { src: `${assets}/hero.webp`, alt: "Glowy Care Serum entre flores rosadas" },
    { src: `${assets}/drop.webp`, alt: "Detalle de una gota de sérum" },
    { src: `${assets}/routine.webp`, alt: "Ejemplo de aplicación en la mejilla" },
    { src: `${assets}/serum.png`, alt: "Frasco original de Glowy Care de 30 ml", cutout: true },
  ],
  packImage: `${assets}/serum.png`,
  benefits: [
    { icon: "drop", label: "Humecta" },
    { icon: "feather", label: "Suaviza" },
    { icon: "shine", label: "Acondiciona" },
  ],
  bundles: [
    { quantity: 1, label: "1 frasco", subtitle: "30 ml", units: "1 frasco", contents: "1 frasco de 30 ml", price: 169000, shipping: 40000 },
    { quantity: 3, label: "Pack 2 + 1", subtitle: "3 frascos de 30 ml", units: "3 frascos", contents: "3 frascos de 30 ml", price: 338000, shipping: 0 },
    { quantity: 5, label: "Pack 3 + 2", subtitle: "5 frascos de 30 ml", units: "5 frascos", contents: "5 frascos de 30 ml", price: 507000, shipping: 0 },
    { quantity: 7, label: "Pack 4 + 3", subtitle: "7 frascos de 30 ml", units: "7 frascos", contents: "7 frascos de 30 ml", price: 676000, shipping: 0 },
    { quantity: 9, label: "Pack 5 + 4", subtitle: "9 frascos de 30 ml", units: "9 frascos", contents: "9 frascos de 30 ml", price: 845000, shipping: 0 },
  ],
  ingredients: {
    nav: "Ingredientes", eyebrow: "Ingredientes destacados",
    heading: { text: "Dentro de", emphasis: "cada gota." },
    photo: { src: `${assets}/drop.webp`, alt: "Textura del sérum en una pipeta" },
    entries: [
      ["Ácido hialurónico", "Un ingrediente humectante que ayuda a retener agua en la superficie de la piel."],
      ["Niacinamida", "Una forma de vitamina B3 que se usa en cosmética para cuidar la barrera de la piel."],
      ["Pantenol", "También conocido como provitamina B5, ayuda a mantener la piel suave."],
    ],
  },
  usage: {
    nav: "Modo de uso", eyebrow: "Modo de uso",
    heading: { text: "Tu ritual", emphasis: "diario." },
    photo: { src: `${assets}/routine.webp`, alt: "Ejemplo de aplicación del sérum sobre la mejilla" },
    entries: [
      ["Limpia tu rostro", "Usa el sérum sobre la piel limpia, por la mañana o por la noche."],
      ["Aplica 2 o 3 gotas", "Distribuye el sérum suavemente. Evita el contorno de los ojos y la piel lesionada."],
      ["Completa tu rutina", "Si lo aplicas por la mañana, termina con protector solar."],
    ],
  },
  faq: {
    nav: "Preguntas frecuentes", heading: { text: "Preguntas", emphasis: "frecuentes" },
    entries: [
      ["¿Cuánto cuesta el envío?", "Para un frasco, el envío cuesta $40.000 COP y el total es $209.000 COP. Los packs de 3, 5, 7 y 9 frascos incluyen el envío sin costo adicional."],
      ["¿Cómo funciona el pago contra entrega?", "Primero se confirma por teléfono el pedido, el valor total y la dirección. Pagas al recibir el paquete."],
      ["¿Hay cobertura en mi municipio?", "La entrega depende de la zona. Al confirmar tu pedido por teléfono, consulta la cobertura y el plazo para tu municipio."],
      ["¿Qué incluye el pack 2 + 1?", "Recibes tres frascos de 30 ml. Pagas dos y el tercero es de regalo. El total es $338.000 COP con envío incluido."],
    ],
  },
  checkoutFields: { name: "Nombre completo", phone: "Celular", city: "Ciudad o municipio" },
  sampleFields: [["Nombre completo", "Andrea Pérez"], ["Celular", "+57 300 000 0000"], ["Ciudad o municipio", "Bogotá"]],
  footerLinks: { help: storefrontCopy.es.helpAndContact, privacy: storefrontCopy.es.privacy, terms: storefrontCopy.es.terms },
  copy: {
    openMenu: "Abrir menú", closeMenu: "Cerrar menú", product: "Producto", review: "Revisar mi pedido",
    previous: "Imagen anterior", next: "Imagen siguiente", zoom: "Ampliar imagen", photos: "Fotos del producto",
    viewer: "Galería ampliada", close: "Cerrar", choose: "Elige tu presentación", pricesIn: "Precios en",
    options: "Presentaciones", freeShipping: "Envío gratis", more: "Ver más packs", less: "Ver menos packs",
    shipping: "Envío", free: "Gratis", buy: "Pedir ahora", totalWithShipping: "Total con envío",
    order: "Tu pedido", edit: "Cambiar cantidad", items: "Productos", totalDue: "Total al recibir",
    notice: "Simulación con datos de ejemplo. No se enviará ningún pedido.",
    simulate: "Simular pedido", complete: "Simulación completa",
    result: "{units} de {name} · {total} {currency} con envío.",
    disclaimer: "Esta es una demostración. No se envió ningún pedido ni se guardaron datos personales.",
    back: "Volver al producto",
    footer: [
      `© ${new Date().getFullYear()} DailyShop Africa. Todos los derechos reservados.`,
    ],
  },
};

const landings: readonly LandingProduct[] = [glowyCare];

export function getLandingProduct(country: string, slug: string) {
  return landings.find(product => product.country.code === country && product.slug === slug);
}

// A catalog edit must never attach old promotional terms to a different offer.
export function getBundleLanding(market: Market, listing: Listing) {
  const product = getLandingProduct(market.code, listing.product.slug);
  if (!product || product.currency !== market.currency || product.provider !== listing.offer.provider
    || product.offerId !== listing.offer.externalId) return;
  const scale = 10 ** currencyFractionDigits(market.currency);
  if (product.bundles[0].price * scale !== listing.price) return;
  return product;
}

export function resolveBundleOrder(market: Market, listing: Listing, selection: FormDataEntryValue | null) {
  const product = getBundleLanding(market, listing);
  const pack = product?.bundles.find(bundle => String(bundle.quantity) === selection);
  if (!pack) return;
  const scale = 10 ** currencyFractionDigits(market.currency);
  const paid = pack.price * scale / listing.price;
  if (!Number.isInteger(paid) || paid < 1 || paid > pack.quantity) return;
  return {
    paid,
    gifts: pack.quantity - paid,
    shipping: pack.shipping * scale,
    description: `${pack.label} · ${pack.contents} · ${pack.price + pack.shipping} ${market.currency}`,
  };
}
