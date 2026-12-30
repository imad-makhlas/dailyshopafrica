import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Category } from "@/domain/catalog";
import styles from "./mobile-store-home.module.css";

export function CategoryStrip({ categories, label, product, base = "/products", query = "", current, desktop = false }: {
  categories: (Category & { productCount?: number })[];
  label: string;
  product: string;
  base?: string;
  query?: string;
  current?: string;
  desktop?: boolean;
}) {
  if (!categories.length) return null;
  return <nav className={desktop ? "home-categories" : styles.categories} aria-label={label}>
    {categories.map(({ slug, name, image, productCount }) => {
      const params = new URLSearchParams(query);
      if (current !== slug) params.set("category", slug);
      return <Link key={slug} href={params.size ? `${base}?${params}` : base}
        aria-current={current === slug ? "true" : undefined}>
        <span className={desktop ? "home-category-photo" : styles.categoryPhoto}>
          <Image src={slug === "parfums" ? "/images/category-parfums.webp" : image} alt="" fill sizes={desktop ? "84px" : "64px"} />
        </span>
        <span className={styles.categoryName}>{name}</span>
        {!desktop && categories.length === 1 && <>
          <span className={styles.categoryCount}>{productCount} {product}{productCount === 1 ? "" : "s"}</span>
          <ArrowUpRight size={19} strokeWidth={1.7} aria-hidden />
        </>}
      </Link>;
    })}
  </nav>;
}
