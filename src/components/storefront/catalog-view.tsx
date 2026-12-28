import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { getCatalogPage } from "@/data/storefront";
import { catalogPageSize, filtersSchema, type Category } from "@/domain/catalog";
import type { Market } from "@/domain/markets";
import { Button } from "@/components/ui/button";
import { ProductCard } from "./cards";
import { CatalogChoice } from "./catalog-choice";

const sortChoices = [
  { value: "featured", label: "Notre sélection" },
  { value: "new", label: "Nouveautés" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
];

export function Breadcrumb({ links, current }: { links: { href: string; label: string }[]; current: string }) {
  return <nav className="breadcrumb" aria-label="Fil d’Ariane">
    {links.map(({ href, label }) => <span className="inline-flex items-center gap-2" key={href}>
      <Link href={href}>{label}</Link><ChevronRight size={12} aria-hidden />
    </span>)}
    <span aria-current="page">{current}</span>
  </nav>;
}

export async function CatalogView({ market, categories, search, category }: {
  market: Market;
  categories: Category[];
  search: Record<string, string | string[] | undefined>;
  category?: string;
}) {
  const base = `/${market.code}`;
  const current = categories.find(({ slug }) => slug === category);
  const filters = filtersSchema.parse({ ...search, category: category ?? search.category });
  const { listings, total } = await getCatalogPage(market.code, filters);
  const pageCount = Math.ceil(total / catalogPageSize);
  if (filters.page > Math.max(1, pageCount)) notFound();
  const heading = current?.name ?? "Tous les produits";
  const action = current ? `${base}/categories/${current.slug}` : base + "/products";
  function pageUrl(page: number) {
    const query = new URLSearchParams();
    if (filters.sort !== "featured") query.set("sort", filters.sort);
    if (page > 1) query.set("page", String(page));
    if (filters.q) query.set("q", filters.q);
    if (filters.category && !current) query.set("category", filters.category);
    return query.size ? `${action}?${query}` : action;
  }
  return <div className="container-shell content-page">
    <Breadcrumb links={[{ href: base, label: "Accueil" }]} current={heading} />
    <h1>{heading}</h1>
    <form action={action} className="catalog-filters" data-category-page={Boolean(current)} aria-label="Filtres des produits">
      <label className="field">Rechercher
        <span className="catalog-search">
          <Search size={17} strokeWidth={1.7} aria-hidden />
          <input name="q" type="search" maxLength={100} defaultValue={filters.q} placeholder="Ex. lampe, casque, cabas" />
        </span>
      </label>
      {!current && <CatalogChoice
        key={`category:${filters.category}`}
        name="category"
        label="Catégorie"
        defaultValue={filters.category}
        choices={[{ value: "", label: "Toutes les catégories" }, ...categories.map(({ name, slug }) => ({ value: slug, label: name }))]}
      />}
      <CatalogChoice key={`sort:${filters.sort}`} name="sort" label="Trier par" defaultValue={filters.sort} choices={sortChoices} />
      <Button type="submit">Filtrer <SlidersHorizontal size={15} aria-hidden /></Button>
    </form>
    <p className="muted results-count">{total} produit{total === 1 ? "" : "s"}</p>
    {listings.length ? <div className="card-grid">{listings.map((listing) =>
      <ProductCard market={market} listing={listing} key={listing.product.slug} />)}</div> :
      <div className="empty-state"><p>Aucun produit ne correspond à ces filtres.</p>
        <Link className="text-link" href={action}>Effacer les filtres</Link></div>}
    {pageCount > 1 && <nav className="mt-7 flex flex-wrap items-center justify-center gap-4" aria-label="Pagination">
      {filters.page > 1 && <Link className="text-link" href={pageUrl(filters.page - 1)}><ChevronLeft size={16} aria-hidden /> Précédent</Link>}
      <span className="muted text-sm">Page {filters.page} sur {pageCount}</span>
      {filters.page < pageCount && <Link className="text-link" href={pageUrl(filters.page + 1)}>Suivant <ChevronRight size={16} aria-hidden /></Link>}
    </nav>}
  </div>;
}
