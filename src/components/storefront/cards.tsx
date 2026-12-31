import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { getStorefrontLanguage } from "@/data/storefront-language";
import type { Category, Listing } from "@/domain/catalog";
import { formatOfferPrices, marketNameInLanguage, type Market } from "@/domain/markets";
import { storefrontCopy, type StorefrontLanguage } from "@/domain/storefront-copy";
import { ProductTile } from "./product-tile";

const cardSizes = "(max-width: 640px) 46vw, (max-width: 1440px) 23vw, 310px";

export function CategoryCard({ category, market }: { category: Category; market?: Market }) {
  const href = market ? `/${market.code}/categories/${category.slug}` : `/products?category=${encodeURIComponent(category.slug)}`;
  return <Link className="category-card" href={href}>
    <div className="category-image"><Image src={category.image} alt="" fill sizes={cardSizes} /></div>
    <div className="category-caption"><h3>{category.name}</h3><ArrowUpRight size={18} strokeWidth={1.7} aria-hidden /></div>
  </Link>;
}

export async function ProductCard({ listing, market, showMarket = false, action, language }: {
  listing: Listing; market: Market; showMarket?: boolean; action?: ReactNode; language?: StorefrontLanguage;
}) {
  const locale = language ?? await getStorefrontLanguage();
  const { catalog, pricing } = storefrontCopy[locale];
  const { product, category } = listing;
  const image = product.media.find(({ kind }) => kind === "IMAGE");
  return <ProductTile action={action} pricing={pricing} item={{
    href: `/${market.code}/products/${product.slug}`, name: product.name, image: image?.src ?? null,
    ...formatOfferPrices(listing, market), category: category.name, missing: catalog.imageComing,
    badge: listing.isNew ? catalog.new : undefined,
    country: showMarket ? { code: market.code, name: marketNameInLanguage(market, locale) } : undefined,
  }} />;
}
