import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { marketCountryHeader } from "@/domain/markets";
import { isStorefrontLanguage, languageFromLocale, storefrontCopy, storefrontMarketLanguageCookie, type StorefrontLanguage } from "@/domain/storefront-copy";
import { getMarkets } from "./storefront";

export const storefrontLanguageCookie = "dailyshop_language";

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

export const getStorefrontLanguage = cache(async (): Promise<StorefrontLanguage> => {
  const preferences = await cookies();
  const saved = preferences.get(storefrontLanguageCookie)?.value;
  if (isStorefrontLanguage(saved)) return saved;
  const request = await headers();
  const country = request.get(marketCountryHeader);
  if (country) {
    const market = (await getMarkets()).find(({ code }) => code === country);
    const language = languageFromLocale(market?.locale);
    if (language) return language;
  } else {
    const lastMarketLanguage = preferences.get(storefrontMarketLanguageCookie)?.value;
    if (isStorefrontLanguage(lastMarketLanguage)) return lastMarketLanguage;
  }
  return browserLanguage(request.get("accept-language")) ?? "fr";
});

export async function getStorefrontCopy() {
  return storefrontCopy[await getStorefrontLanguage()];
}
