import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { getCatalogPage, getInternationalCatalog } from "@/data/storefront";
import { getStorefrontCopy } from "@/data/storefront-language";
import { catalogPageSize, filtersSchema, type Category } from "@/domain/catalog";
import { marketHomePath, upcomingMarkets, type Market } from "@/domain/markets";
import { Button } from "@/components/ui/button";
import { ProductCard } from "./cards";
import { CatalogChoice } from "./catalog-choice";

export async function Breadcrumb({ links, current }: { links: { href: string; label: string }[]; current: string }) {
  const { catalog } = await getStorefrontCopy();
  return <nav className="breadcrumb" aria-label={catalog.breadcrumb}>
    {links.map(({ href, label }) => <span className="inline-flex items-center gap-2" key={href}>
      <Link href={href}>{label}</Link><ChevronRight size={12} aria-hidden />
    </span>)}
    <span aria-current="page">{current}</span>
  </nav>;
}

export async function CatalogView({ market, markets, categories, search, category }: {
  market?: Market;
  markets?: Market[];
  categories: Category[];
  search: Record<string, string | string[] | undefined>;
  category?: string;
}) {
  const t = await getStorefrontCopy();
  const labels = t.catalog;
  const base = market ? `/${market.code}` : "";
  const current = categories.find(({ slug }) => slug === category);
  const filters = filtersSchema.parse({ ...search, category: category ?? search.category });
  const { entries, total } = market
    ? await getCatalogPage(market.code, filters).then(({ listings, total }) => ({ entries: listings.map((listing) => ({ listing, market })), total }))
    : await getInternationalCatalog(filters);
  const multipleCurrencies = !market && new Set(markets?.map(({ currency }) => currency)).size > 1;
  const currencyNote = multipleCurrencies ? ` ${labels.byCurrency}` : "";
  const sorts = [
    { value: "featured", label: labels.featured },
    { value: "new", label: t.arrivals },
    { value: "price-asc", label: labels.priceAsc + currencyNote },
    { value: "price-desc", label: labels.priceDesc + currencyNote },
  ];
  const pageCount = Math.ceil(total / catalogPageSize);
  if (filters.page > Math.max(1, pageCount)) notFound();
  const heading = current?.name ?? t.allProducts;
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
    <Breadcrumb links={[{ href: marketHomePath(market?.code), label: t.home }]} current={heading} />
    <h1>{heading}</h1>
    <form action={markets ? "/products" : action} className="catalog-filters" data-category-page={Boolean(current)} data-country-filter={Boolean(markets)} aria-label={labels.filters}>
      <label className="field">{labels.search}
        <span className="catalog-search">
          <Search size={17} strokeWidth={1.7} aria-hidden />
          <input name="q" type="search" maxLength={100} defaultValue={filters.q} placeholder={labels.searchHint} />
        </span>
      </label>
      {!current && <CatalogChoice
        key={`category:${filters.category}`}
        name="category"
        label={labels.category}
        defaultValue={filters.category}
        choices={[{ value: "", label: labels.allCategories }, ...categories.map(({ name, slug }) => ({ value: slug, label: name }))]}
      />}
      {markets && <CatalogChoice
        key={`country:${market?.code}`}
        name="country"
        label={t.country}
        defaultValue={market?.code ?? ""}
        choices={[
          { value: "", label: t.allCountries },
          ...markets.map(({ code, name }) => ({ value: code, label: name })),
          ...upcomingMarkets.filter(({ code }) => !markets.some((entry) => entry.code === code))
            .map(({ code, name }) => ({ value: code, label: name, disabledLabel: t.soon })),
        ]}
      />}
      <CatalogChoice key={`sort:${filters.sort}`} name="sort" label={labels.sort} defaultValue={filters.sort} choices={sorts} />
      <Button type="submit">{labels.filter} <SlidersHorizontal size={15} aria-hidden /></Button>
    </form>
    <p className="muted results-count">{total} {labels.product}{total === 1 ? "" : "s"}</p>
    {entries.length ? <div className="card-grid">{entries.map(({ listing, market: entryMarket }) =>
      <ProductCard market={entryMarket} listing={listing} key={listing.offer.id} showMarket={!market} />)}</div> :
      <div className="empty-state"><p>{labels.empty}</p>
        <Link className="text-link" href={action}>{labels.clear}</Link></div>}
    {pageCount > 1 && <nav className="mt-7 flex flex-wrap items-center justify-center gap-4" aria-label={labels.pagination}>
      {filters.page > 1 && <Link className="text-link" href={pageUrl(filters.page - 1)}><ChevronLeft size={16} aria-hidden /> {labels.previous}</Link>}
      <span className="muted text-sm">Page {filters.page} {labels.of} {pageCount}</span>
      {filters.page < pageCount && <Link className="text-link" href={pageUrl(filters.page + 1)}>{labels.next} <ChevronRight size={16} aria-hidden /></Link>}
    </nav>}
  </div>;
}
