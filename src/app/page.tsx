import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CountryCard, ProductCard } from "@/components/storefront/cards";
import { StoreHeader } from "@/components/storefront/chrome";
import { StoreHero } from "@/components/storefront/store-hero";
import { StructuredData } from "@/components/storefront/structured-data";
import { getInternationalCatalog, getMarkets } from "@/data/storefront";
import { catalogPageSize, filtersSchema } from "@/domain/catalog";
import { upcomingMarkets } from "@/domain/markets";
import { catalogMetadata, noIndex, siteOrigin } from "@/domain/seo";

function catalogFilters(query: Record<string, unknown>) {
  return filtersSchema.parse({ page: query.page, q: query.q, sort: query.sort === "new" ? "new" : "featured" });
}

function selectedCountry(query: Record<string, unknown>) {
  return typeof query.country === "string" && /^[a-z]{2}$/.test(query.country) ? query.country : undefined;
}

export async function generateMetadata({ searchParams }: PageProps<"/">) {
  const query = await searchParams;
  const metadata = catalogMetadata({
    title: "Catalogue Afrique",
    description: "Découvrez les produits disponibles dans les différents pays de DailyShop Africa et consultez leurs prix locaux.",
    path: "/",
    locale: "fr",
    images: [{ src: "/images/hero.webp", alt: "La sélection DailyShop Africa", kind: "IMAGE" }],
  }, catalogFilters(query));
  return selectedCountry(query) ? { ...metadata, alternates: undefined, robots: noIndex } : metadata;
}

export default async function Index({ searchParams }: PageProps<"/">) {
  const query = await searchParams;
  const country = selectedCountry(query);
  const filters = catalogFilters(query);
  const { page, q, sort } = filters;
  const [markets, { entries, total }] = await Promise.all([getMarkets(), getInternationalCatalog(filters, country)]);
  const currentMarket = markets.find(({ code }) => code === country);
  if (country && !currentMarket) notFound();
  const upcoming = upcomingMarkets.filter(({ code }) => !markets.some((market) => market.code === code));
  const pageCount = Math.ceil(total / catalogPageSize);
  if (page > Math.max(1, pageCount)) notFound();
  function pagePath(target: number, marketCode?: string) {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (sort !== "featured") query.set("sort", sort);
    if (marketCode) query.set("country", marketCode);
    if (target > 1) query.set("page", String(target));
    return query.size ? `/?${query}#produits` : "/#produits";
  }
  return <>
    {page === 1 && !q && !country && sort === "featured" && <StructuredData data={{ "@context": "https://schema.org", "@type": "WebSite", name: "DailyShop Africa", url: siteOrigin }} />}
    <StoreHeader markets={markets} search={q} searchCountry={country} />
    <main id="contenu" className="container-shell home">
      <StoreHero href="#produits" />
      <section id="pays" className="home-section" aria-labelledby="country-heading">
        <div className="section-heading">
          <h2 id="country-heading">Nos pays</h2>
          {country && <Link className="text-link" href={pagePath(1)}>Tous les pays</Link>}
        </div>
        <div className="card-grid">
          {markets.map(({ code, name }) => <CountryCard key={code} code={code} name={name} href={pagePath(1, code)} selected={code === country} />)}
          {upcoming.map(({ code, name }) => <CountryCard key={code} code={code} name={name} />)}
        </div>
      </section>
      <section id="produits" className="home-section" aria-labelledby="catalog-heading">
        <div className="section-heading">
          <h2 id="catalog-heading">{q ? `Résultats pour « ${q} »` : currentMarket ? `Produits · ${currentMarket.name}` : "Tous les produits"}</h2>
          {(q || currentMarket) && <p className="muted text-sm">{total} produit{total === 1 ? "" : "s"}</p>}
        </div>
        {entries.length > 0 ? <div className="card-grid">
          {entries.map(({ listing, market }) => <ProductCard key={listing.offer.id} listing={listing} market={market} showMarket />)}
        </div> : <p className="empty-state">Aucun produit disponible pour le moment.</p>}
        {pageCount > 1 && <nav className="mt-7 flex flex-wrap items-center justify-center gap-4" aria-label="Pagination">
          {page > 1 && <Link className="text-link" href={pagePath(page - 1, country)}><ChevronLeft size={16} aria-hidden /> Précédent</Link>}
          <span className="muted text-sm">Page {page} sur {pageCount}</span>
          {page < pageCount && <Link className="text-link" href={pagePath(page + 1, country)}>Suivant <ChevronRight size={16} aria-hidden /></Link>}
        </nav>}
      </section>
    </main>
  </>;
}
