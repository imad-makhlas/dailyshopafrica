"use client";

import { useId, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { formatPrice, type Market } from "@/domain/markets";
import { storefrontCopy, type StorefrontLanguage } from "@/domain/storefront-copy";
import styles from "./mobile-store-home.module.css";

type Option = { value: string; label: string };

function Choices({ name, title, options, selected }: {
  name: string; title: string; options: Option[]; selected: string;
}) {
  return <fieldset>
    <legend>{title}</legend>
    <div className={styles.chips}>
      {options.map(({ value, label }) => <label key={value}>
        <input type="radio" className="sr-only" name={name} value={value} defaultChecked={value === selected} />
        {label}
      </label>)}
    </div>
  </fieldset>;
}

export function StoreSearch({ categories, catalog, search, language, market }: {
  categories: { slug: string; name: string }[]; catalog: string; search?: string;
  language: StorefrontLanguage; market?: Pick<Market, "currency" | "locale">;
}) {
  const t = storefrontCopy[language];
  const copy = t.mobileHome;
  const params = useSearchParams();
  const path = usePathname();
  const router = useRouter();
  const destination = path === "/favorites" ? path : catalog;
  const q = search ?? params.get("q") ?? "";
  const text = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const category = params.get("category") ?? path.split("/categories/")[1] ?? "";
  const sort = params.get("sort") || "featured";
  const maxPrice = market ? params.get("maxPrice") ?? "" : "";
  const active = Boolean(category || maxPrice || sort !== "featured");
  const digits = market ? new Intl.NumberFormat(market.locale, { style: "currency", currency: market.currency })
    .resolvedOptions().maximumFractionDigits ?? 0 : 0;
  const caps = market ? [10000, 15000, 20000].map(amount => amount * 10 ** digits) : [];

  function apply(data: FormData) {
    const query = new URLSearchParams();
    const term = text.current?.value.trim();
    if (term) query.set("q", term);
    for (const key of ["category", "maxPrice", "sort"]) {
      const value = data.get(key);
      if (typeof value === "string" && value && !(key === "sort" && value === "featured")) query.set(key, value);
    }
    dialog.current?.close();
    router.push(query.size ? destination + "?" + query : destination);
  }

  return <>
    <form className="header-search" action={destination} role="search" aria-label={t.searchStore}>
      <button aria-label={t.submitSearch}><Search size={19} strokeWidth={1.7} aria-hidden /></button>
      <input key={path + params.toString()} ref={text} type="search" name="q" placeholder={t.search + "…"} maxLength={100} aria-label={t.search} defaultValue={q} />
      {category && <input type="hidden" name="category" value={category} />}
      {maxPrice && <input type="hidden" name="maxPrice" value={maxPrice} />}
      {sort !== "featured" && <input type="hidden" name="sort" value={sort} />}
      <button type="button" className="home-search-filters" aria-label={t.catalog.filters} aria-haspopup="dialog"
        aria-controls={id} data-active={active} onClick={() => dialog.current?.showModal()}>
        <SlidersHorizontal size={18} strokeWidth={1.7} aria-hidden />
      </button>
    </form>
    <dialog ref={dialog} id={id} className={styles.filterSheet} aria-labelledby={`${id}-title`}
      onClose={event => event.currentTarget.querySelector("form")?.reset()}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <form key={path + params.toString()} onSubmit={event => {
        event.preventDefault();
        apply(new FormData(event.currentTarget));
      }}>
        <div className={styles.sheetHeading}>
          <h2 id={`${id}-title`}>{copy.filters}</h2>
          <button type="button" aria-label={copy.close} onClick={() => dialog.current?.close()}><X size={21} strokeWidth={1.75} aria-hidden /></button>
        </div>
        <div className={styles.sheetOptions}>
          <Choices title={t.catalog.category} name="category" selected={category} options={[
            { value: "", label: copy.allCategories }, ...categories.map(c => ({ value: c.slug, label: c.name })),
          ]} />
          {market ? <Choices title={copy.cap} name="maxPrice" selected={maxPrice} options={[
            { value: "", label: copy.anyPrice }, ...caps.map(value => ({ value: String(value), label: formatPrice(value, market) })),
          ]} /> : <p>{copy.chooseCountry}</p>}
          <Choices title={t.catalog.sort} name="sort" selected={sort} options={[
            { value: "featured", label: copy.featured },
            ...(sort === "new" ? [{ value: "new", label: t.arrivals }] : []),
            { value: "price-asc", label: t.catalog.priceAsc },
            { value: "price-desc", label: t.catalog.priceDesc },
          ]} />
        </div>
        <div className={styles.sheetActions}>
          <button type="button" className={styles.reset} onClick={() => {
            if (text.current) text.current.value = "";
            apply(new FormData());
          }}>{copy.reset}</button>
          <button type="submit" className={styles.primary}>{copy.apply}</button>
        </div>
      </form>
    </dialog>
  </>;
}
