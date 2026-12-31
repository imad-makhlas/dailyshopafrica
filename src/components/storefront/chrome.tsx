import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { getMarketCategories, getMarkets } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import type { Category } from "@/domain/catalog";
import { marketNameInLanguage, type Market } from "@/domain/markets";
import { MarketFlag } from "./market-flag";
import { StorefrontDocumentLanguage, StorePreferences } from "./store-preferences";
import { StoreTabs } from "./mobile-tabs";
import { StoreSearch } from "./store-search";
import { FooterGroup } from "./footer-group";

function Wordmark({ home, showIcon = true }: { home: string; showIcon?: boolean }) {
  return <Link className="wordmark" href="/" aria-label={`DailyShop Africa, ${home.toLowerCase()}`}>
    {showIcon && <span className="wordmark-icon"><ShoppingBag size={20} strokeWidth={1.75} aria-hidden /></span>}
    <span>DailyShop<span className="wordmark-africa"> Africa</span></span>
  </Link>;
}

export async function ProductPageHeader({ market }: { market: Market }) {
  const [t, language] = await Promise.all([getStorefrontCopy(), getStorefrontLanguage()]);
  return <header className="product-page-header">
    <StorefrontDocumentLanguage language={language} marketLocale={market.locale} />
    <a className="skip-link" href="#contenu">{t.skip}</a>
    <div className="product-page-shell product-page-header-inner">
      <Wordmark home={t.home} showIcon={false} />
      <span className="product-page-market"><MarketFlag code={market.code} /> {marketNameInLanguage(market, language)}</span>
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
    <StorefrontDocumentLanguage language={language} marketLocale={market?.locale} />
    <a className="skip-link" href="#contenu">{t.skip}</a>
    <div className="container-shell header-main">
      <Wordmark home={t.home} />
      <StoreSearch categories={categories.map(({slug,name}) => ({slug,name}))} catalog={catalog} search={search}
        market={market ?? (new Set(markets.map(item => item.currency)).size === 1 ? markets[0] : undefined)}
        language={language} />
      <div className="header-actions">
        <StorePreferences
          market={market && { code: market.code, name: marketNameInLanguage(market, language) }}
          markets={markets.map((entry) => ({ code: entry.code, name: marketNameInLanguage(entry, language) }))}
          language={language}
          copy={{ country: t.country, language: t.language, allCountries: t.allCountries }}
        />
      </div>
    </div>
    <div className="header-nav-wrap">
      <StoreTabs copy={t.mobileHome} label={t.navigation} home={t.home} base={base} desktop />
    </div>
  </header>;
}

export async function StoreFooter({ market, markets = [] }: { market?: Market; markets?: Market[] }) {
  const [t, language, categories] = await Promise.all([getStorefrontCopy(), getStorefrontLanguage(), getMarketCategories(market?.code)]);
  const base = market ? `/${market.code}` : "";
  const footerMarkets = market ? [market] : markets;
  return <>
    <StoreTabs copy={t.mobileHome} label={t.navigation} home={t.home} base={base} />
    <footer className="site-footer">
      <div className="container-shell">
        <div className="footer-grid">
          <div className="footer-brand"><Wordmark home={t.home} /><p>{t.brandDescription}</p></div>
          <FooterGroup title={t.shop}>
            <Link href={base + "/products"}>{t.allProducts}</Link>
            <Link href={base + "/products?sort=new"}>{t.arrivals}</Link>
            {categories.slice(0, 3).map(({ slug, name }) => <Link key={slug} href={market ? `${base}/categories/${slug}` : `/products?category=${encodeURIComponent(slug)}`}>{name}</Link>)}
          </FooterGroup>
          <FooterGroup id="service-client" title={t.customerService}>
            {footerMarkets.map((entry) => <div className="footer-market-links" key={entry.code}>
              {footerMarkets.length > 1 && <p><MarketFlag code={entry.code} />{marketNameInLanguage(entry, language)}</p>}
              <Link href={`/${entry.code}/support`}>{t.help}</Link>
              <Link href={`/${entry.code}/contact`}>{t.contact}</Link>
            </div>)}
          </FooterGroup>
          {footerMarkets.length > 0 && <FooterGroup title={t.information}>
            {footerMarkets.map((entry) => <div className="footer-market-links" key={entry.code}>
              {footerMarkets.length > 1 && <p><MarketFlag code={entry.code} />{marketNameInLanguage(entry, language)}</p>}
              <Link href={`/${entry.code}/privacy`}>{t.privacy}</Link>
              <Link href={`/${entry.code}/terms`}>{t.terms}</Link>
            </div>)}
          </FooterGroup>}
        </div>
        <div className="footer-bottom"><small>© {new Date().getFullYear()} DailyShop Africa. {t.copyright}</small></div>
      </div>
    </footer>
  </>;
}
