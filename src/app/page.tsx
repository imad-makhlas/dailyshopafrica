import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, MapPin } from "lucide-react";
import { Wordmark } from "@/components/storefront/chrome";
import { StructuredData } from "@/components/storefront/structured-data";
import { getMarkets } from "@/data/storefront";
import { upcomingMarkets } from "@/domain/markets";
import { publicMetadata, siteOrigin } from "@/domain/seo";

export const metadata = publicMetadata({
  title: "Choisir votre pays",
  description: "Retrouvez DailyShop Africa dans votre pays et découvrez les produits disponibles dans votre catalogue local.",
  path: "/",
  locale: "fr",
  images: [{ src: "/images/hero.webp", alt: "La sélection DailyShop Africa", kind: "IMAGE" }],
});

export default async function Index() {
  await connection();
  const markets = await getMarkets();
  const upcoming = upcomingMarkets.filter(({ code }) => !markets.some((market) => market.code === code));
  return <>
    <StructuredData data={{ "@context": "https://schema.org", "@type": "WebSite", name: "DailyShop Africa", url: siteOrigin }} />
    <header className="product-page-header">
      <div className="product-page-shell product-page-header-inner"><Wordmark href="/" /></div>
    </header>
    <main className="container-shell home">
      <section className="hero" aria-labelledby="choose-market">
        <div className="hero-copy">
          <h1 id="choose-market">Choisissez votre pays</h1>
          <p className="hero-description">Explorez les produits et les prix disponibles dans votre pays.</p>
          {markets.length > 0 ? <ul className="country-list">
            {markets.map(({ code, name }) => <li key={code}>
              <Link href={`/${code}`}><MapPin size={19} aria-hidden /><span>{name}</span><ArrowRight size={17} aria-hidden /></Link>
            </li>)}
          </ul> : <p>Aucun catalogue local n’est ouvert pour le moment.</p>}
          {upcoming.length > 0 && <p className="country-upcoming">Bientôt {upcoming.map(({ name }) => name).join(" et ")}.</p>}
        </div>
        <div className="hero-image">
          <Image src="/images/hero.webp" alt="" fill preload sizes="(max-width: 720px) 94vw, 56vw" />
        </div>
      </section>
    </main>
  </>;
}
