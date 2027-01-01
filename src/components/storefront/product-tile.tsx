import Image from "next/image";
import type { ReactNode } from "react";
import type { StorefrontCopy } from "@/domain/storefront-copy";
import { MarketFlag } from "./market-flag";
import { OfferPrice, type DisplayPrices } from "./offer-price";
import { ProductLink } from "./product-link";

export type ProductTileData = DisplayPrices & {
  href: string; name: string; image: string | null; category: string;
  country?: { name: string; code: string };
  badge?: string; missing: string;
};

export function ProductTile({ item, action, pricing }: { item: ProductTileData; action?: ReactNode; pricing: StorefrontCopy["pricing"] }) {
  return <article className="product-card">
    <ProductLink href={item.href}>
      <div className="product-image">
        {item.image ? <Image src={item.image} alt="" fill sizes="(max-width: 720px) 46vw, (max-width: 1440px) 23vw, 310px" /> : <span>{item.missing}</span>}
        {item.badge && <span className="product-tag">{item.badge}</span>}
      </div>
      <div className="product-caption">
        <p className="product-category">{item.category}{item.country && <span className="product-card-market">· <MarketFlag code={item.country.code} /> {item.country.name}</span>}</p>
        <h3>{item.name}</h3><p className="product-price"><OfferPrice price={item.price} previousPrice={item.previousPrice} labels={pricing} /></p>
      </div>
    </ProductLink>
    {action}
  </article>;
}
