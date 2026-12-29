import Link from "next/link";
import { ArrowDownRight, Headphones, MapPin, Search, ShoppingBag } from "lucide-react";
import { getMarketCategories, getMarkets } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import type { Category } from "@/domain/catalog";
import type { Market } from "@/domain/markets";
import { MarketFlag } from "./market-flag";
import { StorePreferences } from "./store-preferences";

function Wordmark({ home, showIcon = true }: { home: string; showIcon?: boolean }) {
  return <Link className="wordmark" href="/" aria-label={`DailyShop Africa, ${home.toLowerCase()}`}>
    {showIcon && <span className="wordmark-icon"><ShoppingBag size={20} strokeWidth={1.75} aria-hidden /></span>}
    <span>DailyShop<span className="wordmark-africa"> Africa</span></span>
  </Link>;
}

export async function ProductPageHeader({ market }: { market: Market }) {
  const t = await getStorefrontCopy();
  return <header className="product-page-header">
    <a className="skip-link" href="#contenu">{t.skip}</a>
    <div className="product-page-shell product-page-header-inner">
      <Wordmark home={t.home} showIcon={false} />
      <span className="product-page-market"><MarketFlag code={market.code} /> {market.name}</span>
    </div>
  </header>;
}

export async function ProductPageFooter({ market }: { market: Market }) {
  const t = await getStorefrontCopy();
  return <footer className="product-page-footer">
    <div className="product-page-shell product-footer-inner">
      <small>© {new Date().getFullYear()} DailyShop Africa. {t.copyright}</small>
      <Link href={`/${market.code}/privacy`}>{t.privacy}</Link>
      <Link href={`/${market.code}/terms`}>{t.terms}</Link>
    </div>
  </footer>;
}

export async function StoreHeader({ market, categories = [], search }: {
  market?: Market; categories?: Category[]; search?: string;
}) {
  const [t, language, markets] = await Promise.all([getStorefrontCopy(), getStorefrontLanguage(), getMarkets()]);
  const base = market ? `/${market.code}` : "";
  const catalog = `${base}/products`;
  return <header className="site-header">
    <a className="skip-link" href="#contenu">{t.skip}</a>
    <div className="market-bar">
      <MapPin size={13} strokeWidth={1.8} aria-hidden />
      <span>{market?.name ?? t.allCountries}</span>
    </div>
    <div className="container-shell header-main">
      <Wordmark home={t.home} />
      <form className="header-search" action={catalog} role="search" aria-label={t.searchStore}>
        <button aria-label={t.submitSearch}><Search size={19} strokeWidth={1.7} aria-hidden /></button>
        <input type="search" name="q" placeholder={`${t.search}…`} maxLength={100} aria-label={t.search} defaultValue={search} />
      </form>
      <div className="header-actions">
        <StorePreferences
          market={market && { code: market.code, name: market.name }}
          markets={markets.map(({ code, name }) => ({ code, name }))}
          language={language}
          copy={{ country: t.country, language: t.language, allCountries: t.allCountries }}
        />
        <Link href={market ? base + "/support" : "#service-client"} className="header-help" aria-label={t.helpAndContact}><Headphones size={20} strokeWidth={1.5} aria-hidden /></Link>
      </div>
    </div>
    <div className="header-nav-wrap">
      <nav className="container-shell header-nav" aria-label={t.navigation}>
        <Link className="nav-main" href={catalog}>{t.allProducts}</Link>
        {categories.map(({ slug, name }) => <Link key={slug} href={market ? `${base}/categories/${slug}` : `/products?category=${encodeURIComponent(slug)}`}>{name}</Link>)}
        <Link className="nav-new" href={`${catalog}?sort=new`}>{t.arrivals} <ArrowDownRight size={14} aria-hidden /></Link>
      </nav>
    </div>
  </header>;
}

export async function StoreFooter({ market, markets = [] }: { market?: Market; markets?: Market[] }) {
  const [t, categories] = await Promise.all([getStorefrontCopy(), getMarketCategories(market?.code)]);
  const base = market ? `/${market.code}` : "";
  const footerMarkets = market ? [market] : markets;
  return <footer className="site-footer">
    <div className="container-shell">
      <div className="footer-grid">
        <div className="footer-brand"><Wordmark home={t.home} /><p>{t.brandDescription}</p></div>
        <nav className="footer-links" aria-labelledby="footer-shop"><h2 id="footer-shop">{t.shop}</h2>
          <Link href={base + "/products"}>{t.allProducts}</Link>
          <Link href={base + "/products?sort=new"}>{t.arrivals}</Link>
          {categories.slice(0, 3).map(({ slug, name }) => <Link key={slug} href={market ? `${base}/categories/${slug}` : `/products?category=${encodeURIComponent(slug)}`}>{name}</Link>)}
        </nav>
        <nav className="footer-links" id="service-client" aria-labelledby="footer-support"><h2 id="footer-support">{t.customerService}</h2>
          {footerMarkets.map(({ code, name }) => <div className="footer-market-links" key={code}>
            {footerMarkets.length > 1 && <p><MarketFlag code={code} />{name}</p>}
            <Link href={`/${code}/support`}>{t.help}</Link>
            <Link href={`/${code}/contact`}>{t.contact}</Link>
          </div>)}
        </nav>
        {footerMarkets.length > 0 && <nav className="footer-links" aria-labelledby="footer-info"><h2 id="footer-info">{t.information}</h2>
          {footerMarkets.map(({ code, name }) => <div className="footer-market-links" key={code}>
            {footerMarkets.length > 1 && <p><MarketFlag code={code} />{name}</p>}
            <Link href={`/${code}/privacy`}>{t.privacy}</Link>
            <Link href={`/${code}/terms`}>{t.terms}</Link>
          </div>)}
        </nav>}
      </div>
      <div className="footer-bottom"><small>© {new Date().getFullYear()} DailyShop Africa. {t.copyright}</small></div>
    </div>
  </footer>;
}
