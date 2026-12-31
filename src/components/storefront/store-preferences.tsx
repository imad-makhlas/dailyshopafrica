"use client";

import Link from "next/link";
import { Check, ChevronDown, Globe, Type } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Market } from "@/domain/markets";
import { languageFromLocale, storefrontLanguages, storefrontMarketLanguageCookie, type StorefrontCopy, type StorefrontLanguage } from "@/domain/storefront-copy";
import { setStorefrontLanguage } from "./language-action";
import { MarketFlag } from "./market-flag";

type MarketOption = Pick<Market, "code" | "name">;

export function StorefrontDocumentLanguage({ language, marketLocale }: { language: StorefrontLanguage; marketLocale?: string }) {
  useEffect(() => {
    document.documentElement.lang = language;
    const marketLanguage = languageFromLocale(marketLocale);
    if (marketLanguage) {
      document.cookie = `${storefrontMarketLanguageCookie}=${marketLanguage}; Path=/; SameSite=Lax`;
    }
  }, [language, marketLocale]);
  return null;
}

export function StorePreferences({ market, markets, language, copy }: {
  market?: MarketOption;
  markets: MarketOption[];
  language: StorefrontLanguage;
  copy: Pick<StorefrontCopy, "country" | "language" | "allCountries">;
}) {
  const container = useRef<HTMLDivElement>(null);

  function closeMenu(restoreFocus = false) {
    const menu = container.current?.querySelector<HTMLDetailsElement>("details[open]");
    if (!menu) return;
    menu.open = false;
    if (restoreFocus) menu.querySelector("summary")?.focus();
  }

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) closeMenu();
    }
    document.addEventListener("pointerdown", dismiss, true);
    return () => document.removeEventListener("pointerdown", dismiss, true);
  }, []);

  return <div className="store-preferences" ref={container}
    onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
    }}
    onKeyDown={(event) => {
      if (event.key === "Escape" && event.currentTarget.querySelector("details[open]")) {
        event.preventDefault();
        closeMenu(true);
      }
    }}>
    <details className="store-preference" name="store-preferences">
      <summary aria-label={`${copy.country}, ${market?.name ?? copy.allCountries}`}>
        {market ? <MarketFlag code={market.code} /> : <Globe size={17} strokeWidth={1.5} aria-hidden />}
        <span className="store-preference-label">{market?.name ?? copy.allCountries}</span>
        <ChevronDown className="store-preference-chevron" size={13} strokeWidth={1.6} aria-hidden />
      </summary>
      <div className="store-preference-options">
        <Link href="/products" aria-current={!market ? "true" : undefined} onClick={() => closeMenu()}>
          <Globe size={15} strokeWidth={1.5} aria-hidden />{copy.allCountries}
          {!market && <Check size={14} className="store-preference-check" aria-hidden />}
        </Link>
        {markets.map(({ code, name }) => <Link key={code} href={`/${code}/products`} aria-current={code === market?.code ? "true" : undefined} onClick={() => closeMenu()}>
          <MarketFlag code={code} />{name}
          {code === market?.code && <Check size={14} className="store-preference-check" aria-hidden />}
        </Link>)}
      </div>
    </details>
    <details className="store-preference store-preference-language" name="store-preferences">
      <summary aria-label={`${copy.language}, ${storefrontLanguages[language]}`}>
        <Type className="store-preference-icon" size={16} strokeWidth={1.5} aria-hidden />
        <span className="store-preference-label">{storefrontLanguages[language]}</span>
        <span className="store-preference-short" aria-hidden>{language.toUpperCase()}</span>
        <ChevronDown className="store-preference-chevron" size={13} strokeWidth={1.6} aria-hidden />
      </summary>
      <form className="store-preference-options" action={setStorefrontLanguage} onSubmit={() => closeMenu(true)}>
        {Object.entries(storefrontLanguages).map(([option, label]) => <button key={option} type="submit" name="language" value={option} lang={option} aria-current={language === option ? "true" : undefined}>
          {label}{language === option && <Check size={14} className="store-preference-check" aria-hidden />}
        </button>)}
      </form>
    </details>
  </div>;
}
