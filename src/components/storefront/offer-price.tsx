import type { StorefrontCopy } from "@/domain/storefront-copy";

export type DisplayPrices = { price: string; previousPrice?: string };

export function OfferPrice({ price, previousPrice, labels }: DisplayPrices & { labels: StorefrontCopy["pricing"] }) {
  if (!previousPrice) return price;
  return <span className="offer-prices">
    <s><span className="sr-only">{labels.previous} </span>{previousPrice}</s>
    <span><span className="sr-only">{labels.current} </span>{price}</span>
  </span>;
}
