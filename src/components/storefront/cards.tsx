import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Category, Listing } from "@/domain/catalog";
import { formatPrice, type Market } from "@/domain/markets";

const cardSizes = "(max-width: 640px) 46vw, (max-width: 1440px) 23vw, 310px";

export function CategoryCard({ category, market }: { category: Category; market: Market }) {
  return <Link className="category-card" href={`/${market.code}/categories/${category.slug}`}>
    <div className="category-image"><Image src={category.image} alt="" fill sizes={cardSizes} /></div>
    <div className="category-caption"><h3>{category.name}</h3><ArrowUpRight size={18} strokeWidth={1.7} aria-hidden /></div>
  </Link>;
}

export function ProductCard({ listing, market }: { listing: Listing; market: Market }) {
  const { product, category, price } = listing;
  const image = product.media.find(({ kind }) => kind === "IMAGE");
  return <article className="product-card">
    <Link href={`/${market.code}/products/${product.slug}`}>
      <div className="product-image">
        {image ? <Image src={image.src} alt="" fill sizes={cardSizes} /> : <span>Photo à venir</span>}
        {listing.isNew && <span className="product-tag">Nouveau</span>}
      </div>
      <div className="product-caption"><p className="product-category">{category.name}</p>
        <h3>{product.name}</h3><p className="product-price">{formatPrice(price, market)}</p>
      </div>
    </Link>
  </article>;
}
