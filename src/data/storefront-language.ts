import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { marketCountryHeader } from "@/domain/markets";
import { isStorefrontLanguage, languageFromLocale, storefrontCopy, storefrontMarketLanguageCookie, type StorefrontLanguage } from "@/domain/storefront-copy";
import { getMarkets } from "./storefront";

function storefrontLanguageCookie(country?: string) {
  return country ? `dailyshop_language_${country}` : "dailyshop_language";
}

function browserLanguage(acceptLanguage: string | null) {
  let preferred: StorefrontLanguage | undefined;
  let highestQuality = 0;
  for (const entry of (acceptLanguage ?? "").split(",")) {
    const [tag, ...parameters] = entry.trim().toLowerCase().split(";");
    const language = languageFromLocale(tag);
    const quality = Number(parameters.find((parameter) => parameter.trim().startsWith("q="))?.trim().slice(2) ?? 1);
    if (language && quality > highestQuality && quality <= 1) {
      preferred = language;
      highestQuality = quality;
    }
  }
  return preferred;
}

const getLanguageContext = cache(async () => {
  const [preferences, request] = await Promise.all([cookies(), headers()]);
  const country = request.get(marketCountryHeader);
  const remembered = preferences.get(storefrontMarketLanguageCookie)?.value;
  const match = /^([a-z]{2}):(fr|en|es)$/.exec(remembered ?? "");
  const rememberedLanguage = match?.[2] ?? remembered;
  return {
    request, preferences, country,
    rememberedLanguage,
    preferenceCookie: storefrontLanguageCookie(country ?? match?.[1]),
  };
});

export async function getStorefrontLanguagePreferenceCookie() {
  return (await getLanguageContext()).preferenceCookie;
}

export const getStorefrontLanguage = cache(async (): Promise<StorefrontLanguage> => {
  const { request, preferences, country, rememberedLanguage, preferenceCookie } = await getLanguageContext();
  const saved = preferences.get(preferenceCookie)?.value;
  if (isStorefrontLanguage(saved)) return saved;
  if (country) {
    const market = (await getMarkets()).find(({ code }) => code === country);
    const language = languageFromLocale(market?.locale);
    if (language) return language;
  } else if (isStorefrontLanguage(rememberedLanguage)) {
    return rememberedLanguage;
  }
  return browserLanguage(request.get("accept-language")) ?? "fr";
});

export async function getStorefrontCopy() {
  return storefrontCopy[await getStorefrontLanguage()];
}
