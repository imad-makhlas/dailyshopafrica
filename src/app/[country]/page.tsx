import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, Headphones, Truck } from "lucide-react";
import { CategoryCard, ProductCard } from "@/components/storefront/cards";
import { StructuredData } from "@/components/storefront/structured-data";
import { buttonClass } from "@/components/ui/button";
import { getHomeListings, getMarketCategories, requireMarket } from "@/data/storefront";
import { publicMetadata, siteOrigin } from "@/domain/seo";

export async function generateMetadata({ params }: PageProps<"/[country]">): Promise<Metadata> {
  const { country } = await params;
  const [market, categories] = await Promise.all([requireMarket(country), getMarketCategories(country)]);
  const selection = categories.map(({ name }) => name).join(", ");
  return publicMetadata({
    title: `Sélection de produits – ${market.name}`,
    description: selection ? `Découvrez la sélection DailyShop Africa pour ${market.name}. ${selection}. Consultez les nouveautés et les fiches produit.`
      : `Découvrez les produits et nouveautés de DailyShop Africa pour ${market.name}.`,
    path: `/${market.code}`,
    locale: market.locale,
    images: [{ src: "/images/hero.webp", alt: "La sélection DailyShop Africa", kind: "IMAGE" }],
  });
}

export default async function Home({ params }: PageProps<"/[country]">) {
  const { country } = await params;
  const [market, categories, { popular, arrivals }] = await Promise.all([
    requireMarket(country), getMarketCategories(country), getHomeListings(country),
  ]);
  const base = `/${country}`;

  return <>
    {country === "ci" && <StructuredData data={{ "@context": "https://schema.org", "@type": "WebSite", name: "DailyShop Africa", url: siteOrigin }} />}
    <div className="container-shell home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">La sélection DailyShop</p>
          <h1 id="hero-title">Les essentiels,<br />bien choisis.</h1>
          <p className="hero-description">Maison, tech, beauté et lifestyle. Des objets utiles et soignés, pour chaque jour.</p>
          <Link className={buttonClass()} href={base + "/products"}>Explorer la boutique <ArrowRight size={17} aria-hidden /></Link>
        </div>
        <div className="hero-image">
          <Image src="/images/hero.webp" alt="Céramique et linge écru baignés de lumière naturelle" fill preload sizes="(max-width: 720px) 94vw, (max-width: 1440px) 56vw, 735px" />
        </div>
      </section>

      <section className="home-section" aria-labelledby="categories">
        <div className="section-heading">
          <h2 id="categories">Nos univers</h2>
          <Link className="text-link" href={base + "/products"}>Tout explorer <ArrowRight size={16} aria-hidden /></Link>
        </div>
        {categories.length > 0 ? <div className="card-grid">
          {categories.map((category) => <CategoryCard key={category.slug} category={category} market={market} />)}
        </div> : <p className="muted">La sélection pour ce pays sera publiée ici.</p>}
      </section>
      {popular.length > 0 && <section className="home-section" aria-labelledby="popular">
        <div className="section-heading"><h2 id="popular">Produits populaires</h2>
          <Link className="text-link" href={base + "/products"}>Voir les produits <ArrowRight size={16} aria-hidden /></Link></div>
        <div className="card-grid">{popular.map((listing) => <ProductCard key={listing.product.slug} listing={listing} market={market} />)}</div>
      </section>}
      {arrivals.length > 0 && <section className="home-section" aria-labelledby="arrivals">
        <div className="section-heading"><h2 id="arrivals">Nouveautés</h2>
          <Link className="text-link" href={base + "/products?sort=new"}>Voir les nouveautés <ArrowRight size={16} aria-hidden /></Link></div>
        <div className="card-grid">{arrivals.map((listing) => <ProductCard key={listing.product.slug} listing={listing} market={market} />)}</div>
      </section>}
      <section className="service-bar" aria-label="Services de la boutique">
        <Link href={base + "/support#livraison"}><Truck size={26} strokeWidth={1.5} aria-hidden /><div><h2>Livraison locale</h2><p>Conditions de livraison</p></div></Link>
        <Link href={base + "/support#paiement"}><Banknote size={26} strokeWidth={1.5} aria-hidden /><div><h2>Paiement à la livraison</h2><p>Fonctionnement du paiement</p></div></Link>
        <Link href={base + "/contact"}><Headphones size={25} strokeWidth={1.5} aria-hidden /><div><h2>Aide & contact</h2><p>Service client</p></div></Link>
      </section>
    </div>
  </>;
}
