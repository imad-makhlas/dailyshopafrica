import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, Headphones, Truck } from "lucide-react";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import type { Category, Listing, Media } from "@/domain/catalog";
import { formatOfferPrices, marketNameInLanguage, type Market } from "@/domain/markets";
import { ProductCard } from "./cards";
import { StoreHero } from "./store-hero";
import { CampaignSpotlight } from "./campaign-spotlight";
import { CategoryStrip } from "./category-strip";
import { FavoriteButton } from "./mobile-favorites";
import styles from "./desktop-home.module.css";

type MarketListing = { listing: Listing; market: Market };

export async function StoreHome({ market, supportMarket, categories, arrivals, selection, campaigns }: {
  market?: Market;
  supportMarket?: Market;
  categories: Category[];
  arrivals: MarketListing[];
  selection: MarketListing[];
  campaigns: (MarketListing & { campaignSlug: string; media: Media[] })[];
}) {
  const [t, language] = await Promise.all([getStorefrontCopy(), getStorefrontLanguage()]);
  const sections = t.homeSections;
  const products = market ? `/${market.code}/products` : "/products";
  const supportCode = (market ?? supportMarket)?.code;
  const support = supportCode ? `/${supportCode}/support` : "#service-client";
  const featured = campaigns.map(({ listing, market, campaignSlug, media }) => ({
    name: listing.product.name,
    country: marketNameInLanguage(market, language),
    ...formatOfferPrices(listing, market),
    image: media.find(({ kind }) => kind === "IMAGE")?.src
      ?? listing.product.media.find(({ kind }) => kind === "IMAGE")?.src,
    href: `/${market.code}/landing/${campaignSlug}`,
  }));
  const collections = categories
    .filter(category => [...selection, ...arrivals].some(({ listing }) => listing.category.slug === category.slug))
    .map(category => {
      if (category.slug === "parfums") {
        return { ...category, name: sections.perfume, image: "/images/collection-parfums.webp", priority: 0 };
      }
      if (category.slug === "facial-care" || category.slug === "beauty-care") {
        return { ...category, name: sections.care, image: "/landing/dailyshop-v2/routine.webp", priority: 1 };
      }
      return { ...category, priority: 2 };
    })
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 2);
  return <div className="container-shell home">
    <div className="home-masthead" data-spotlight={featured.length > 0}>
      <StoreHero href={products} />
      {featured.length > 0 && <CampaignSpotlight products={featured} copy={t.spotlight} pricing={t.pricing} missingImage={t.catalog.imageComing} />}
    </div>
    <CategoryStrip categories={categories} label={sections.categories} product={t.catalog.product} base={products} desktop />
    <section className="home-daily" aria-labelledby="daily-selection">
      <div className="section-heading">
        <h2 id="daily-selection">{t.mobileHome.selection} <em>{t.mobileHome.today}</em></h2>
        <Link className="text-link" href={products}>{t.mobileHome.seeAll}</Link>
      </div>
      {selection.length ? <div className="card-grid">{selection.slice(0, 4).map(({ listing, market: entryMarket }) =>
        <ProductCard key={listing.offer.id} listing={listing} market={entryMarket} showMarket={!market}
          action={<FavoriteButton href={`/${entryMarket.code}/products/${listing.product.slug}`}
            name={listing.product.name} copy={t.mobileHome} />} />)}</div>
        : <p className="muted">{sections.empty}</p>}
    </section>
    {arrivals.length > 0 && <section className="home-section" aria-labelledby="arrivals">
      <div className="section-heading"><h2 id="arrivals">{t.arrivals}</h2>
        <Link className="text-link" href={`${products}?sort=new`}>{t.seeArrivals} <ArrowRight size={16} aria-hidden /></Link></div>
      <div className="card-grid">{arrivals.map(({ listing, market: entryMarket }) =>
        <ProductCard key={listing.offer.id} listing={listing} market={entryMarket} showMarket={!market} />)}</div>
    </section>}
    {collections.length > 0 && <section className={styles.collections} aria-label={sections.categories}>
      {collections.map(category => <Link key={category.slug} href={`${products}?category=${encodeURIComponent(category.slug)}`}>
        <Image src={category.image} alt="" fill sizes="(max-width: 1416px) 45vw, 644px" />
        <h2>{category.name}</h2>
        <span>{sections.collection}</span>
      </Link>)}
    </section>}
    <section className={`service-bar ${styles.mobileServices}`} aria-label={sections.services}>
      <Link href={supportCode ? `${support}#livraison` : support}><Truck size={26} strokeWidth={1.5} aria-hidden /><div><h2>{sections.localDelivery}</h2><p>{sections.deliveryTerms}</p></div></Link>
      <Link href={supportCode ? `${support}#paiement` : support}><Banknote size={26} strokeWidth={1.5} aria-hidden /><div><h2>{sections.payment}</h2><p>{sections.paymentDetails}</p></div></Link>
      <Link href={supportCode ? `/${supportCode}/contact` : support}><Headphones size={25} strokeWidth={1.5} aria-hidden /><div><h2>{sections.help}</h2><p>{t.customerService}</p></div></Link>
    </section>
  </div>;
}
