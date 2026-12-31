import { randomUUID } from "node:crypto";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MasterLanding } from "@/components/landing/master-landing";
import { productName, type LandingProduct } from "@/components/landing/types";
import { ProductCard } from "@/components/storefront/cards";
import { OrderForm } from "@/components/storefront/order-form";
import { StructuredData } from "@/components/storefront/structured-data";
import { buildCampaignLanding } from "@/data/campaign-landing";
import { getProductSuggestions } from "@/data/storefront";
import { getStorefrontCopy, getStorefrontLanguage } from "@/data/storefront-language";
import type { Campaign, Listing } from "@/domain/catalog";
import { currencyFractionDigits, formatOfferPrices, type Market } from "@/domain/markets";
import type { Attribution } from "@/domain/order";
import { siteOrigin } from "@/domain/seo";
import { checkoutMode } from "@/integrations/checkout-mode";
import { FavoriteButton } from "./mobile-favorites";
import { getSupportCopy } from "./store-info";

export type ProductLandingDesign = Pick<LandingProduct,
  "title" | "variant" | "category" | "categoryIcon" | "description" | "shots" | "theme" | "benefits" | "ingredients" | "usage">;

export async function ProductPresentation({ listing, market, campaign, path, attribution, design }: {
  listing: Listing; market: Market; campaign?: Campaign; path: string; attribution: Attribution; design?: ProductLandingDesign;
}) {
  const { product, category, price } = listing;
  const [suggestions, t, language, mode, support] = await Promise.all([
    getProductSuggestions(market.code, product.slug, category.slug), getStorefrontCopy(), getStorefrontLanguage(),
    checkoutMode(listing.offer), getSupportCopy(),
  ]);
  const catalogLanding = buildCampaignLanding({
    id: listing.offer.id, slug: product.slug, listing, market, config: campaign, demo: false, language,
  });
  const landing = design ? { ...catalogLanding, ...design, photoTheme: undefined } : catalogLanding;
  if (mode !== "simulation" && /simul|d[ée]mo|essayer le formulaire/i.test(landing.copy.buy)) landing.copy.buy = t.product.order;
  const base = `/${market.code}`;
  const prices = formatOfferPrices(listing, market);
  const images = landing.shots.filter(({ kind }) => kind !== "VIDEO").map(({ src }) => new URL(src, siteOrigin).href);
  const url = new URL(path, siteOrigin).href;

  return <>
    {mode && mode !== "simulation" && <StructuredData data={{
      "@context": "https://schema.org", "@type": "Product",
      name: productName(landing), description: landing.description, url, category: category.name,
      ...(images.length ? { image: images } : {}),
      offers: { "@type": "Offer", url, price: price / 10 ** currencyFractionDigits(market.currency), priceCurrency: market.currency },
    }} />}
    <MasterLanding key={path} product={landing} publicPurchase={{
      href: mode ? "#commande" : undefined,
      unavailable: t.order.notOrderable,
      perUnit: t.product.perUnit,
      previousPrice: prices.previousPrice,
      help: t.helpAndContact,
      privacy: t.privacy,
      terms: t.terms,
    }} galleryExtras={<FavoriteButton href={`${base}/products/${product.slug}`} name={product.name} copy={t.mobileHome} />}
    order={mode && <section id="commande" tabIndex={-1} aria-labelledby="product-order">
      <h2 id="product-order">{t.product.orderHeading}</h2>
      <p>{prices.price} {t.product.perUnit}</p>
      <OrderForm market={market} unitPrice={price} slug={product.slug} reference={randomUUID()} attribution={attribution}
        copy={t.order} mode={mode} pagePath={path} embedded />
    </section>}
    supportingContent={<>
      {campaign?.details && <section aria-labelledby="product-details">
        <h2 id="product-details">{t.product.details}</h2><p>{campaign.details}</p>
      </section>}
      <section aria-labelledby="product-help">
        <h2 id="product-help">{t.helpAndContact}</h2>
        {market.delivery && <details><summary>{t.homeSections.deliveryTerms}</summary><p>{market.delivery}</p></details>}
        <details><summary>{t.homeSections.payment}</summary><p>{support.paymentDetails}</p></details>
        <Link href={`${base}/contact`}>{t.contact}</Link>
      </section>
      {suggestions.length > 0 && <section aria-labelledby="product-suggestions">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="product-suggestions">{t.product.suggestions}</h2>
          <Link className="text-link" href={`${base}/products?sort=new`}>{t.seeArrivals} <ArrowRight size={15} aria-hidden /></Link>
        </div>
        <div className="card-grid">
          {suggestions.map(suggestion => <ProductCard key={suggestion.product.slug} listing={suggestion} market={market} />)}
        </div>
      </section>}
    </>} />
  </>;
}
