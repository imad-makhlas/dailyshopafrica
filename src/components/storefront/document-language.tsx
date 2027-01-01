"use client";

import { useEffect } from "react";
import { languageFromLocale, storefrontMarketLanguageCookie } from "@/domain/storefront-copy";

export function StorefrontDocumentLanguage({ language, marketCode, marketLocale }: {
  language: string; marketCode?: string; marketLocale?: string;
}) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = language;
    const marketLanguage = languageFromLocale(marketLocale) ?? languageFromLocale(language);
    if (marketCode && marketLanguage) {
      document.cookie = `${storefrontMarketLanguageCookie}=${marketCode}:${marketLanguage}; Path=/; SameSite=Lax`;
    }
    return () => { root.lang = previous; };
  }, [language, marketCode, marketLocale]);

  return null;
}
