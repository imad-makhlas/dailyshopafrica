"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { StorefrontCopy } from "@/domain/storefront-copy";
import { FavoriteToggle, useFavorites } from "./mobile-favorites";
import { ProductTile, type ProductTileData } from "./product-tile";
import styles from "./mobile-store-home.module.css";

function onResize(listener: () => void) {
  const media = window.matchMedia("(max-width: 720px)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

export function CatalogResults({ items, savedOnly, featured, filtered, offset, limit, reset, copy, labels, pricing, multi }: {
  items: ProductTileData[]; savedOnly: boolean; featured: boolean; filtered: boolean;
  offset: number; limit: number; reset: string; copy: StorefrontCopy["mobileHome"]; labels: StorefrontCopy["catalog"]; multi: boolean;
  pricing: StorefrontCopy["pricing"];
}) {
  const favorites = useFavorites();
  const mobile = useSyncExternalStore(onResize, () => window.matchMedia("(max-width: 720px)").matches, () => false);
  const saved = (item: ProductTileData) => item.href in favorites;
  let visible = items;
  if (savedOnly) visible = items.filter(saved);
  else if (!mobile) visible = items.slice(offset, offset + limit);
  else if (featured) visible = [...items.filter(saved), ...items.filter(item => !saved(item))];

  const count = visible.length;
  const emptyFavorites = savedOnly && !count && (!filtered || !Object.keys(favorites).length);
  return <>
    <div className={savedOnly ? styles.savedHeading : styles.catalogHeading}>
      <h1>{savedOnly ? copy.myFavorites : copy.catalog}</h1>
      <span aria-live="polite">{count} {count === 1 ? copy.item : copy.items}</span>
    </div>
    {count > 0 ? <div className={`card-grid ${styles.products} ${styles.catalogCards}`} data-multi={multi}>
      {visible.map(item => <ProductTile key={item.href} item={item} pricing={pricing}
        action={(mobile || savedOnly) && <FavoriteToggle selected={saved(item)} href={item.href} name={item.name} copy={copy} />} />)}
    </div> : emptyFavorites ? <div className={styles.noFavorites}>
      <Heart size={36} strokeWidth={1.65} aria-hidden />
      <h2>{copy.noFavorites}</h2><p>{copy.empty}</p>
      <Link href="/products" className={styles.primary}>{copy.browse}</Link>
    </div> : <div className="empty-state"><p>{labels.empty}</p>
      <Link className="text-link" href={reset}>{labels.clear}</Link>
    </div>}
  </>;
}
