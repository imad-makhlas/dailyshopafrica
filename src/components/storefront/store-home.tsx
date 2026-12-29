import Link from "next/link";
import { ArrowRight, Banknote, Headphones, Truck } from "lucide-react";
import { getStorefrontCopy } from "@/data/storefront-language";
import type { Category, Listing } from "@/domain/catalog";
import { formatPrice, type Market } from "@/domain/markets";
import { CategoryCard, ProductCard } from "./cards";
import { StoreHero } from "./store-hero";

type MarketListing = { listing: Listing; market: Market };

export async function StoreHome({ market, supportMarket, categories, popular, arrivals, selection }: {
  market?: Market;
  supportMarket?: Market;
  categories: Category[];
  popular: MarketListing[];
  arrivals: MarketListing[];
  selection: MarketListing[];
}) {
  const t = await getStorefrontCopy();
  const sections = t.homeSections;
  const products = market ? `/${market.code}/products` : "/products";
  const supportCode = (market ?? supportMarket)?.code;
  const support = supportCode ? `/${supportCode}/support` : "#service-client";
  const featuredOffer = selection.find(({ listing }) => listing.product.media.some(({ kind }) => kind === "IMAGE"));
  const featuredImage = featuredOffer?.listing.product.media.find(({ kind }) => kind === "IMAGE");
  const featured = featuredOffer && featuredImage ? {
    name: featuredOffer.listing.product.name,
    category: featuredOffer.listing.category.name,
    price: formatPrice(featuredOffer.listing.price, featuredOffer.market),
    image: featuredImage.src,
    href: `/${featuredOffer.market.code}/products/${featuredOffer.listing.product.slug}`,
  } : undefined;
  return <div className="container-shell home">
    <StoreHero href={products} featured={featured} />

    <section className="home-section" aria-labelledby="categories">
      <div className="section-heading">
        <h2 id="categories">{sections.categories}</h2>
        <Link className="text-link" href={products}>{sections.explore} <ArrowRight size={16} aria-hidden /></Link>
      </div>
      {categories.length > 0 ? <div className="card-grid">
        {categories.map((category) => <CategoryCard key={category.slug} category={category} market={market} />)}
      </div> : <p className="muted">{sections.empty}</p>}
    </section>
    {popular.length > 0 && <section className="home-section" aria-labelledby="popular">
      <div className="section-heading"><h2 id="popular">{sections.popular}</h2>
        <Link className="text-link" href={products}>{sections.seeProducts} <ArrowRight size={16} aria-hidden /></Link></div>
      <div className="card-grid">{popular.map(({ listing, market: entryMarket }) =>
        <ProductCard key={listing.offer.id} listing={listing} market={entryMarket} showMarket={!market} />)}</div>
    </section>}
    {arrivals.length > 0 && <section className="home-section" aria-labelledby="arrivals">
      <div className="section-heading"><h2 id="arrivals">{t.arrivals}</h2>
        <Link className="text-link" href={`${products}?sort=new`}>{t.seeArrivals} <ArrowRight size={16} aria-hidden /></Link></div>
      <div className="card-grid">{arrivals.map(({ listing, market: entryMarket }) =>
        <ProductCard key={listing.offer.id} listing={listing} market={entryMarket} showMarket={!market} />)}</div>
    </section>}
    <section className="service-bar" aria-label={sections.services}>
      <Link href={supportCode ? `${support}#livraison` : support}><Truck size={26} strokeWidth={1.5} aria-hidden /><div><h2>{sections.localDelivery}</h2><p>{sections.deliveryTerms}</p></div></Link>
      <Link href={supportCode ? `${support}#paiement` : support}><Banknote size={26} strokeWidth={1.5} aria-hidden /><div><h2>{market ? sections.cashOnDelivery : sections.payment}</h2><p>{sections.paymentDetails}</p></div></Link>
      <Link href={supportCode ? `/${supportCode}/contact` : support}><Headphones size={25} strokeWidth={1.5} aria-hidden /><div><h2>{sections.help}</h2><p>{t.customerService}</p></div></Link>
    </section>
  </div>;
}
