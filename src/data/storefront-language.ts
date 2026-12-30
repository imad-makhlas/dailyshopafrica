import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { marketCountryHeader } from "@/domain/markets";
import { isStorefrontLanguage, storefrontCopy, type StorefrontLanguage } from "@/domain/storefront-copy";
import { getMarkets } from "./storefront";

export const storefrontLanguageCookie = "dailyshop_language";

function prefersSpanish(acceptLanguage: string | null) {
  let preferred: StorefrontLanguage | undefined;
  let highestQuality = 0;
  for (const entry of (acceptLanguage ?? "").split(",")) {
    const [tag, ...parameters] = entry.trim().toLowerCase().split(";");
    const language = tag.trim().split("-")[0];
    const quality = Number(parameters.find((parameter) => parameter.trim().startsWith("q="))?.trim().slice(2) ?? 1);
    if (isStorefrontLanguage(language) && quality > highestQuality && quality <= 1) {
      preferred = language;
      highestQuality = quality;
    }
  }
  return preferred === "es";
}

export const getStorefrontLanguage = cache(async (): Promise<StorefrontLanguage> => {
  const saved = (await cookies()).get(storefrontLanguageCookie)?.value;
  if (isStorefrontLanguage(saved)) return saved;
  const request = await headers();
  const country = request.get(marketCountryHeader);
  if (country && (await getMarkets()).some(({ code, locale }) => code === country && locale.startsWith("es-"))) return "es";
  return prefersSpanish(request.get("accept-language")) ? "es" : "fr";
});

export async function getStorefrontCopy() {
  return storefrontCopy[await getStorefrontLanguage()];
}
