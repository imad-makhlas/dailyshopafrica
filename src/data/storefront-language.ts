import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { storefrontCopy, type StorefrontLanguage } from "@/domain/storefront-copy";

export const storefrontLanguageCookie = "dailyshop_language";

export const getStorefrontLanguage = cache(async (): Promise<StorefrontLanguage> => {
  return (await cookies()).get(storefrontLanguageCookie)?.value === "en" ? "en" : "fr";
});

export async function getStorefrontCopy() {
  return storefrontCopy[await getStorefrontLanguage()];
}
