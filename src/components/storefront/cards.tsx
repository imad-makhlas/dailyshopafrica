import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getStorefrontCopy } from "@/data/storefront-language";
import type { Category, Listing } from "@/domain/catalog";
import { formatPrice, type Market } from "@/domain/markets";
import { MarketFlag } from "./market-flag";

const cardSizes = "(max-width: 640px) 46vw, (max-width: 1440px) 23vw, 310px";

export function CategoryCard({ category, market }: { category: Category; market?: Market }) {
  const href = market ? `/${market.code}/categories/${category.slug}` : `/products?category=${encodeURIComponent(category.slug)}`;
  return <Link className="category-card" href={href}>
    <div className="category-image"><Image src={category.image} alt="" fill sizes={cardSizes} /></div>
    <div className="category-caption"><h3>{category.name}</h3><ArrowUpRight size={18} strokeWidth={1.7} aria-hidden /></div>
  </Link>;
}

export async function ProductCard({ listing, market, showMarket = false }: { listing: Listing; market: Market; showMarket?: boolean }) {
  const { catalog } = await getStorefrontCopy();
  const { product, category, price } = listing;
  const image = product.media.find(({ kind }) => kind === "IMAGE");
  return <article className="product-card">
    <Link href={`/${market.code}/products/${product.slug}`}>
      <div className="product-image">
        {image ? <Image src={image.src} alt="" fill sizes={cardSizes} /> : <span>{catalog.imageComing}</span>}
        {listing.isNew && <span className="product-tag">{catalog.new}</span>}
      </div>
      <div className="product-caption"><p className="product-category">{category.name}{showMarket && <span className="product-card-market">· <MarketFlag code={market.code} /> {market.name}</span>}</p>
        <h3>{product.name}</h3><p className="product-price">{formatPrice(price, market)}</p>
      </div>
    </Link>
  </article>;
}
