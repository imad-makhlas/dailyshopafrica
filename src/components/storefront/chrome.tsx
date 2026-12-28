import Link from "next/link";
import { ArrowDownRight, ChevronDown, Globe2, Headphones, MapPin, Search, ShoppingBag } from "lucide-react";
import type { Category } from "@/domain/catalog";
import { upcomingMarkets, type Market } from "@/domain/markets";

export function Wordmark({ href, showIcon = true }: { href: string; showIcon?: boolean }) {
  return <Link className="wordmark" href={href} aria-label="DailyShop Africa, accueil">
    {showIcon && <span className="wordmark-icon"><ShoppingBag size={20} strokeWidth={1.75} aria-hidden /></span>}
    <span>DailyShop<span className="wordmark-africa"> Africa</span></span>
  </Link>;
}

function MarketFlag({ code }: { code: string }) {
  return code === "ci" ? <span className="flag-ci" aria-hidden /> : <Globe2 size={16} aria-hidden />;
}

export function ProductPageHeader({ market }: { market: Market }) {
  return <header className="product-page-header">
    <a className="skip-link" href="#contenu">Aller au contenu</a>
    <div className="product-page-shell product-page-header-inner">
      <Wordmark href={`/${market.code}`} showIcon={false} />
      <span className="product-page-market"><MarketFlag code={market.code} /> {market.name}</span>
    </div>
  </header>;
}

export function ProductPageFooter({ market }: { market: Market }) {
  return <footer className="product-page-footer">
    <p className="product-page-shell">© {new Date().getFullYear()} DailyShop Africa · <Link href={`/${market.code}/privacy`}>Confidentialité</Link></p>
  </footer>;
}

export function StoreHeader({ market, markets, categories = [], search, searchCountry }: {
  market?: Market; markets: Market[]; categories?: Category[]; search?: string; searchCountry?: string;
}) {
  const base = market ? `/${market.code}` : "";
  return <header className="site-header">
    <a className="skip-link" href="#contenu">Aller au contenu</a>
    <div className="market-bar"><MapPin size={13} strokeWidth={1.8} aria-hidden /> {market?.name ?? "Tous les pays"}</div>
    <div className="container-shell header-main">
      <Wordmark href={base || "/"} />
      <form className="header-search" action={market ? base + "/products" : "/#produits"} role="search" aria-label="Recherche dans la boutique">
        {searchCountry && <input type="hidden" name="country" value={searchCountry} />}
        <button aria-label="Lancer la recherche"><Search size={19} strokeWidth={1.7} aria-hidden /></button>
        <input type="search" name="q" placeholder="Rechercher un produit…" maxLength={100} aria-label="Rechercher un produit" defaultValue={search} />
      </form>
      <div className="header-tools">
        <details className="market-picker">
          <summary aria-label={market ? `Choisir le pays, ${market.name} sélectionné` : "Choisir le pays"}>
            {market ? <MarketFlag code={market.code} /> : <Globe2 size={16} aria-hidden />}<span className="market-picker-name">{market?.name ?? "Tous les pays"}</span><ChevronDown size={14} aria-hidden />
          </summary>
          <div className="market-menu">
            <p>Pays de livraison</p>
            {markets.map((entry) => <Link key={entry.code} href={`/${entry.code}`} aria-current={entry.code === market?.code ? "true" : undefined}>
              <MarketFlag code={entry.code} /> {entry.name}
            </Link>)}
            {upcomingMarkets.filter((entry) => !markets.some(({ code }) => code === entry.code)).map((entry) =>
              <span className="market-inactive" key={entry.code}>{entry.name}<small>Bientôt</small></span>)}
            <Link href="/">Tous les pays</Link>
          </div>
        </details>
        <Link href={market ? base + "/support" : "/#pays"} className="header-help" aria-label={market ? "Aide et contact" : "Choisir un pays pour accéder à l’aide"}><Headphones size={21} strokeWidth={1.65} aria-hidden /></Link>
      </div>
    </div>
    <div className="header-nav-wrap">
      <nav className="container-shell header-nav" aria-label="Navigation principale">
        <Link className="nav-main" href={market ? base + "/products" : "/#produits"}>Tous les produits</Link>
        {!market && <Link href="/#pays">Nos pays</Link>}
        {categories.map(({ slug, name }) => <Link key={slug} href={`${base}/categories/${slug}`}>{name}</Link>)}
        <Link className="nav-new" href={market ? base + "/products?sort=new" : `/?sort=new${searchCountry ? `&country=${searchCountry}` : ""}#produits`}>Nouveautés <ArrowDownRight size={14} aria-hidden /></Link>
      </nav>
    </div>
  </header>;
}

export function StoreFooter({ market }: { market: Market }) {
  const base = `/${market.code}`;
  return <footer className="site-footer">
    <div className="container-shell">
      <div className="footer-grid">
        <div className="footer-brand"><Wordmark href={base} /><p>Des essentiels bien choisis pour le quotidien.</p></div>
        <div className="footer-links"><h2>Boutique</h2>
          <Link href={base + "/products"}>Tous les produits</Link>
          <Link href={base + "/products?sort=new"}>Nouveautés</Link>
        </div>
        <div className="footer-links"><h2>Service client</h2>
          <Link href={base + "/support"}>Aide & livraison</Link>
          <Link href={base + "/contact"}>Contact</Link>
        </div>
        <div className="footer-links"><h2>Informations</h2>
          <Link href={base + "/privacy"}>Confidentialité</Link>
          <Link href={base + "/terms"}>Conditions générales</Link>
        </div>
      </div>
      <div className="footer-bottom"><small>© {new Date().getFullYear()} DailyShop Africa</small><span><MarketFlag code={market.code} /> {market.name} · Français</span></div>
    </div>
  </footer>;
}
