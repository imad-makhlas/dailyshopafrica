import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { getCatalogCards } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import { catalogPageSize, filtersSchema, type Category } from "@/domain/catalog";
import { formatOfferPrices, marketHomePath, marketNameInLanguage, upcomingMarkets, type Market } from "@/domain/markets";
import { Button } from "@/components/ui/button";
import { CategoryStrip } from "./category-strip";
import { CatalogResults } from "./catalog-results";
import styles from "./mobile-store-home.module.css";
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

export async function CatalogView({ market, markets, categories, search, category, savedOnly = false }: {
  market?: Market;
  markets?: Market[];
  categories: Category[];
  search: Record<string, string | string[] | undefined>;
  category?: string;
  savedOnly?: boolean;
}) {
  const [t, language] = await Promise.all([getStorefrontCopy(), getStorefrontLanguage()]);
  const labels = t.catalog;
  const base = market ? `/${market.code}` : "";
  const current = categories.find(({ slug }) => slug === category);
  const filters = filtersSchema.parse({ ...search, category: category ?? search.category });
  const multipleCurrencies = !market && new Set(markets?.map(({ currency }) => currency)).size > 1;
  if (multipleCurrencies) filters.maxPrice = undefined;
  const entries = await getCatalogCards(filters, market?.code);
  const total = entries.length;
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
  const action = savedOnly ? "/favorites" : current ? `${base}/categories/${current.slug}` : base + "/products";
  function pageQuery(page: number, includeCategory = true) {
    const query = new URLSearchParams();
    if (filters.sort !== "featured") query.set("sort", filters.sort);
    if (page > 1) query.set("page", String(page));
    if (filters.q) query.set("q", filters.q);
    if (filters.maxPrice) query.set("maxPrice", String(filters.maxPrice));
    if (includeCategory && filters.category && !current) query.set("category", filters.category);
    return query.toString();
  }
  function pageUrl(page: number) {
    const query = pageQuery(page);
    return query ? `${action}?${query}` : action;
  }
  return <div className={`container-shell content-page ${styles.catalogPage}`}>
    {!savedOnly && <div className={styles.desktopControls}>
      <Breadcrumb links={[{ href: marketHomePath(market?.code), label: t.home }]} current={heading} />
      <h1>{heading}</h1>
      <form id="catalog-filters" action={markets ? "/products" : action} className="catalog-filters" data-category-page={Boolean(current)} data-country-filter={Boolean(markets)} aria-label={labels.filters}>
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
            ...markets.map((entry) => ({ value: entry.code, label: marketNameInLanguage(entry, language) })),
            ...upcomingMarkets.filter(({ code }) => !markets.some((entry) => entry.code === code))
              .map((entry) => ({ value: entry.code, label: marketNameInLanguage(entry, language), disabledLabel: t.soon })),
          ]}
        />}
        <CatalogChoice key={`sort:${filters.sort}`} name="sort" label={labels.sort} defaultValue={filters.sort} choices={sorts} />
        <Button type="submit">{labels.filter} <SlidersHorizontal size={15} aria-hidden /></Button>
      </form>
      <p className="muted results-count">{total} {labels.product}{total === 1 ? "" : "s"}</p>
    </div>}
    {!savedOnly && <div className={styles.mobileOnly}>
      <CategoryStrip categories={categories} label={t.homeSections.categories} product={labels.product}
        current={filters.category} base={base + "/products"} query={pageQuery(1, false)} />
    </div>}
    <CatalogResults savedOnly={savedOnly} copy={t.mobileHome} labels={labels} pricing={t.pricing} multi={Boolean(!market && markets && markets.length > 1)}
      reset={savedOnly ? "/favorites" : base + "/products"} featured={filters.sort === "featured"}
      filtered={Boolean(filters.q || filters.maxPrice || filters.category)} offset={(filters.page - 1) * catalogPageSize} limit={catalogPageSize}
      items={entries.map(entry => ({
        href: `/${entry.code}/products/${entry.slug}`, image: entry.image, name: entry.name,
        ...formatOfferPrices(entry, entry), missing: labels.imageComing, category: entry.categoryName,
        country: market ? undefined : { code: entry.code, name: marketNameInLanguage({ code: entry.code, name: entry.marketName }, language) },
        badge: entry.isNew ? labels.new : undefined,
      }))} />
    {!savedOnly && pageCount > 1 && <nav className={`mt-7 flex flex-wrap items-center justify-center gap-4 ${styles.desktopControls}`} aria-label={labels.pagination}>
      {filters.page > 1 && <Link className="text-link" href={pageUrl(filters.page - 1)}><ChevronLeft size={16} aria-hidden /> {labels.previous}</Link>}
      <span className="muted text-sm">{labels.page} {filters.page} {labels.of} {pageCount}</span>
      {filters.page < pageCount && <Link className="text-link" href={pageUrl(filters.page + 1)}>{labels.next} <ChevronRight size={16} aria-hidden /></Link>}
    </nav>}
  </div>;
}
