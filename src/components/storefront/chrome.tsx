import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { getMarketCategories, getMarkets } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import type { Category } from "@/domain/catalog";
import { marketNameInLanguage, type Market } from "@/domain/markets";
import type { StorefrontCopy } from "@/domain/storefront-copy";
import { MarketFlag } from "./market-flag";
import { StorefrontDocumentLanguage } from "./document-language";
import { StorePreferences } from "./store-preferences";
import { StoreTabs } from "./mobile-tabs";
import { StoreSearch } from "./store-search";
import { FooterGroup } from "./footer-group";
import { DesktopFooterSupport } from "./desktop-footer-support";
import styles from "./desktop-footer.module.css";

function Wordmark({ home, showIcon = true, footer = false }: { home: string; showIcon?: boolean; footer?: boolean }) {
  return <Link className="wordmark" href="/" aria-label={`DailyShop Africa, ${home.toLowerCase()}`}>
    {showIcon && <span className="wordmark-icon"><ShoppingBag size={20} strokeWidth={1.75} aria-hidden /></span>}
    {footer && <svg className={styles.flower} viewBox="0 0 24 24" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => <path key={i} transform={`rotate(${i * 40} 12 12)`} d="M12 11.5Q7 4.7 12 0Q16.7 4.3 12 11.5Z" />)}
    </svg>}
    <span>DailyShop<span className="wordmark-africa"> Africa</span></span>
  </Link>;
}

export async function ProductPageHeader({ market }: { market: Market }) {
  const [t, language] = await Promise.all([getStorefrontCopy(), getStorefrontLanguage()]);
  return <header className="product-page-header">
    <StorefrontDocumentLanguage language={language} marketCode={market.code} marketLocale={market.locale} />
    <a className="skip-link" href="#contenu">{t.skip}</a>
    <div className="product-page-shell product-page-header-inner">
      <Wordmark home={t.home} showIcon={false} />
      <span className="product-page-market"><MarketFlag code={market.code} /> {marketNameInLanguage(market, language)}</span>
    </div>
  </header>;
}

export function DesktopStoreFooter({ copy: t, country }: { copy: StorefrontCopy; country?: string }) {
  return <footer className={styles.footer}>
    <div className={styles.shell}>
      <div className={styles.footerTop}>
        <Wordmark home={t.home} showIcon={false} footer />
        <DesktopFooterSupport copy={{ customerService: t.customerService, helpAndContact: t.helpAndContact,
          homeSections: t.homeSections, mobileHome: { close: t.mobileHome.close } }}
          contactHref={country ? `/${country}/contact` : "/info/contact"}
          helpHref={country ? `/${country}/support` : "/help"} />
      </div>
      <div className={styles.footerBottom}>
        <small>© {new Date().getFullYear()} DailyShop Africa. {t.copyright}</small>
        <nav className={styles.legalLinks} aria-label={t.information}>
          {/* eslint-disable @next/next/no-html-link-for-pages -- Legal pages use document navigation so the links work during hydration. */}
          <a href="/info/privacy">{t.privacy}</a>
          <a href="/info/terms">{t.terms}</a>
          {/* eslint-enable @next/next/no-html-link-for-pages */}
        </nav>
      </div>
    </div>
  </footer>;
}

export async function ProductPageFooter({ market }: { market: Market }) {
  const t = await getStorefrontCopy();
  return <>
    <DesktopStoreFooter copy={t} country={market.code} />
    <footer className={`product-page-footer ${styles.mobileFooter}`}>
      <div className="product-page-shell product-footer-inner">
        <small>© {new Date().getFullYear()} DailyShop Africa. {t.copyright}</small>
        <Link href="/info/privacy">{t.privacy}</Link>
        <Link href="/info/terms">{t.terms}</Link>
      </div>
    </footer>
  </>;
}

export async function StoreHeader({ market, categories = [], search }: {
  market?: Market; categories?: Category[]; search?: string;
}) {
  const [t, language, markets] = await Promise.all([getStorefrontCopy(), getStorefrontLanguage(), getMarkets()]);
  const base = market ? `/${market.code}` : "";
  const catalog = `${base}/products`;
  return <header className="site-header">
    <StorefrontDocumentLanguage language={language} marketCode={market?.code} marketLocale={market?.locale} />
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

export async function StoreFooter({ market }: { market?: Market }) {
  const [t, categories] = await Promise.all([getStorefrontCopy(), getMarketCategories(market?.code)]);
  const base = market ? `/${market.code}` : "";
  return <>
    <StoreTabs copy={t.mobileHome} label={t.navigation} home={t.home} base={base} />
    <DesktopStoreFooter copy={t} country={market?.code} />
    <footer className={`site-footer ${styles.mobileFooter}`}>
      <div className="container-shell">
        <div className="footer-grid">
          <div className="footer-brand"><Wordmark home={t.home} /><p>{t.brandDescription}</p></div>
          <FooterGroup title={t.shop}>
            <Link href={base + "/products"}>{t.allProducts}</Link>
            <Link href={base + "/products?sort=new"}>{t.arrivals}</Link>
            {categories.slice(0, 3).map(({ slug, name }) => <Link key={slug} href={market ? `${base}/categories/${slug}` : `/products?category=${encodeURIComponent(slug)}`}>{name}</Link>)}
          </FooterGroup>
          <FooterGroup id="service-client" title={t.customerService}>
            <Link href="/help">{t.help}</Link>
            <Link href="/info/contact">{t.contact}</Link>
          </FooterGroup>
          <FooterGroup title={t.information}>
            <Link href="/info/privacy">{t.privacy}</Link>
            <Link href="/info/terms">{t.terms}</Link>
          </FooterGroup>
        </div>
        <div className="footer-bottom"><small>© {new Date().getFullYear()} DailyShop Africa. {t.copyright}</small></div>
      </div>
    </footer>
  </>;
}
