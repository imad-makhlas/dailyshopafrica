import type { ProviderKey } from "@/domain/catalog";
import type { Attribution, OrderFormState } from "@/domain/order";
import { currencyFractionDigits, formatPrice } from "@/domain/markets";
import type { IconName } from "./icons";
import type { LandingPhotoTheme } from "./theme";

export type Shot = { src: string; alt: string; cutout?: boolean; kind?: "IMAGE" | "VIDEO" };
export type Heading = { text: string; emphasis?: string };
export type Entry = readonly [title: string, text: string];
export type Story = {
  nav: string;
  eyebrow: string;
  heading: Heading;
  photo?: Shot;
  entries: readonly Entry[];
};

export type Bundle = {
  quantity: number;
  label: string;
  subtitle: string;
  units: string;
  contents: string;
  // Amounts use minor units unless the landing declares bundlePriceUnit.
  price: number;
  shipping: number | null;
  previousPrice?: string;
};

export type LandingTheme = Partial<Record<
  "forest" | "ink" | "muted" | "line" | "accent" | "tint" | "border" | "paper" |
  "brandDot" | "hover" | "selected" | "free" | "sticky" | "button" | "buttonText" | "hoverText" |
  "banner" | "bannerText" | "surfaceText" | "surfaceHeading", string
>>;

export type LandingCopy = {
  openMenu: string;
  closeMenu: string;
  product: string;
  review: string;
  previous: string;
  next: string;
  zoom: string;
  photos: string;
  viewer: string;
  close: string;
  choose: string;
  pricesIn: string;
  options: string;
  freeShipping: string;
  more: string;
  less: string;
  shipping: string;
  shippingPending?: string;
  free: string;
  buy: string;
  totalWithShipping: string;
  order: string;
  edit: string;
  items: string;
  totalDue: string;
  notice: string;
  simulate: string;
  complete: string;
  result: string;
  disclaimer: string;
  back: string;
  footer: readonly string[];
};

export type LandingProduct = {
  id: string;
  slug: string;
  provider: ProviderKey;
  offerId: string;
  country: { code: string; name: string; flag: string };
  locale: string;
  contentLanguage?: string;
  currency: string;
  bundlePriceUnit?: "major";
  theme: LandingTheme;
  photoTheme?: LandingPhotoTheme;
  themeColor: string;
  payment: string;
  banner?: string;
  confirmation?: string;
  title: string;
  variant?: string;
  category: string;
  categoryIcon?: IconName;
  description: string;
  shots: readonly Shot[];
  packImage?: string;
  packPhoto?: boolean;
  benefits?: readonly { icon: IconName; label: string; note?: string }[];
  benefitsHeading?: string;
  bundles: readonly [Bundle, ...Bundle[]];
  ingredients?: Story;
  specifications?: Story;
  usage?: Story;
  faq?: { nav: string; heading: Heading; entries: readonly Entry[] };
  sampleFields: readonly Entry[];
  checkoutFields?: { name: string; phone: string; city: string; address?: string };
  footerLinks?: FooterLinks;
  copy: LandingCopy;
};

export function productName(product: LandingProduct) {
  return [product.title, product.variant].filter(Boolean).join(" ");
}

export function bundlePriceInMinorUnits(amount: number, product: LandingProduct) {
  return product.bundlePriceUnit === "major" ? amount * 10 ** currencyFractionDigits(product.currency) : amount;
}

export function purchaseSummary(product: LandingProduct, pack: Bundle) {
  const money = (amount: number) => formatPrice(bundlePriceInMinorUnits(amount, product), product);
  return {
    pack,
    price: money(pack.price),
    shipping: pack.shipping === null ? product.copy.shippingPending : pack.shipping ? money(pack.shipping) : product.copy.free,
    total: money(pack.price + (pack.shipping ?? 0)),
  };
}

export type Purchase = ReturnType<typeof purchaseSummary>;

export type FooterLinks = {
  help: string;
  privacy: string;
  terms: string;
};

export type BundleCheckout = {
  quantityField: "bundleQuantity" | "quantity";
  submitAction: (state: OrderFormState, data: FormData) => Promise<OrderFormState>;
  attribution: Attribution;
  consent: string;
  submitLabel: string;
  pendingLabel: string;
  fields: NonNullable<LandingProduct["checkoutFields"]>;
  links: FooterLinks;
};

export type UnavailableOffer = {
  help: string;
  unavailable: string;
  perUnit: string;
  previousPrice?: string;
};
