import type { StorefrontLanguage } from "./storefront-copy";

export type Market = {
  code: string;
  name: string;
  locale: string;
  currency: string;
  delivery: string;
};

export const demoMarket: Market = {
  code: "ci",
  name: "Côte d’Ivoire",
  locale: "fr-CI",
  currency: "XOF",
  delivery: "La livraison et le paiement à la réception sont simulés dans cette boutique de démonstration.",
};

export const upcomingMarkets = [
  { code: "bf", name: "Burkina Faso" },
  { code: "tg", name: "Togo" },
] as const;

export const marketCountryHeader = "x-dailyshop-country";
const regionNames = new Map<StorefrontLanguage, Intl.DisplayNames>();
const ivoryCoastNames = { fr: "Côte d’Ivoire", en: "Ivory Coast", es: "Costa de Marfil" };

export function marketNameInLanguage({ code, name }: Pick<Market, "code" | "name">, language: StorefrontLanguage) {
  if (!/^[a-z]{2}$/.test(code)) return name;
  if (code === "ci") return ivoryCoastNames[language];
  let displayNames = regionNames.get(language);
  if (!displayNames) {
    displayNames = new Intl.DisplayNames(language, { type: "region", fallback: "none" });
    regionNames.set(language, displayNames);
  }
  return displayNames.of(code.toUpperCase()) ?? name;
}

export function marketHomePath(code?: string) {
  return !code || code === "ci" ? "/" : `/${code}`;
}

const localFlags = new Set(["ci", "bf", "tg", "sn"]);

export function marketFlagSource(code: string) {
  return localFlags.has(code) ? `/flags/${code}.png` : `https://flagcdn.com/w640/${encodeURIComponent(code)}.png`;
}

export function currencyFractionDigits(currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 0;
}

export function formatPrice(amount: number, { locale, currency }: Pick<Market, "locale" | "currency">) {
  if (currency === "XOF") return `${new Intl.NumberFormat(locale).format(amount)} FCFA`;
  const fractionDigits = currencyFractionDigits(currency);
  const value = amount / 10 ** fractionDigits;
  if (currency === "COP") {
    const pesos = new Intl.NumberFormat(locale, { maximumFractionDigits: fractionDigits }).format(value);
    return `${pesos} COP`;
  }
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
}

export function formatOfferPrices({ price, previousPrice }: { price: number; previousPrice?: number | null }, market: Pick<Market, "locale" | "currency">) {
  return { price: formatPrice(price, market), previousPrice: previousPrice ? formatPrice(previousPrice, market) : undefined };
}
