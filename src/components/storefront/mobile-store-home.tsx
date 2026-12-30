import { CategoryStrip } from "./category-strip";
import Link from "next/link";
import { localDemoEnabled } from "@/data/d1";
import { getStorefrontCopy } from "@/data/storefront-language";
import type { CatalogCategory, Listing } from "@/domain/catalog";
import type { Market } from "@/domain/markets";
import { ProductCard } from "./cards";
import { FavoriteButton } from "./mobile-favorites";
import styles from "./mobile-store-home.module.css";

type MarketListing = { listing: Listing; market: Market };

export async function MobileStoreHome({ categories, selection }: {
  categories: CatalogCategory[];
  selection: MarketListing[];
}) {
  const t = await getStorefrontCopy();
  const copy = t.mobileHome;
  const featured = selection.slice(0, 2);
  const discovery = selection.slice(2);
  // Fill the first row from the selection only while the catalog is small.
  if (discovery.length < 2) discovery.push(...featured.slice().reverse().slice(0, 2 - discovery.length));

  function renderCard({ listing, market }: MarketListing) {
    const { slug, name } = listing.product;
    return <ProductCard key={listing.offer.id} listing={listing} market={market} showMarket
      action={<FavoriteButton href={`/${market.code}/products/${slug}`} name={name} copy={copy} />} />;
  }

  return <div className={styles.mobileHome}>
    <h1 className="sr-only">DailyShop Africa</h1>
    <CategoryStrip categories={categories} label={t.homeSections.categories} product={t.catalog.product} />
    <section className={styles.section} aria-labelledby="mobile-selection">
      <div className={styles.heading}>
        <h2 id="mobile-selection">{copy.selection} <em>{copy.today}</em></h2>
        <Link href="/products">{copy.seeAll}</Link>
      </div>
      {featured.length ? <div className={styles.products}>{featured.map(renderCard)}</div>
        : <p className={styles.empty}>{t.homeSections.empty}</p>}
    </section>
    {discovery.length > 0 && <section className={styles.discovery} aria-labelledby="mobile-discovery">
      <div className={styles.heading}>
        <h2 id="mobile-discovery">{copy.discover}</h2>
        <span>{localDemoEnabled() ? copy.demoItems : `${discovery.length} ${discovery.length === 1 ? copy.item : copy.items}`}</span>
      </div>
      <div className={styles.products}>{discovery.map(renderCard)}</div>
    </section>}
  </div>;
}
