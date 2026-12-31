"use client";

import { useEffect } from "react";
import { languageFromLocale, storefrontMarketLanguageCookie } from "@/domain/storefront-copy";

export function StorefrontDocumentLanguage({ language, marketLocale }: { language: string; marketLocale?: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = language;
    const marketLanguage = languageFromLocale(marketLocale);
    if (marketLanguage) {
      document.cookie = `${storefrontMarketLanguageCookie}=${marketLanguage}; Path=/; SameSite=Lax`;
    }
    return () => { root.lang = previous; };
  }, [language, marketLocale]);

  return null;
}
