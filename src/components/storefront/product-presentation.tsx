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
import { getStorefrontLanguage } from "@/data/storefront-language";
import type { Campaign, Listing } from "@/domain/catalog";
import { currencyFractionDigits, formatOfferPrices, marketHomePath, type Market } from "@/domain/markets";
import type { Attribution } from "@/domain/order";
import { siteOrigin } from "@/domain/seo";
import { checkoutMode } from "@/integrations/checkout-mode";
import { languageFromLocale, storefrontCopy } from "@/domain/storefront-copy";
import { submitOrder } from "./order-actions";
import { FavoriteButton } from "./mobile-favorites";
import { DesktopStoreFooter } from "./chrome";
import { getSupportCopy } from "./store-info";

export async function ProductPresentation({ listing, market, campaign, path, attribution, design }: {
  listing: Listing; market: Market; campaign?: Campaign; path: string; attribution: Attribution; design?: LandingProduct;
}) {
  const { product, category, price } = listing;
  const [mode, suggestions] = await Promise.all([
    checkoutMode(listing.offer), getProductSuggestions(market.code, product.slug, category.slug),
  ]);
  const language = languageFromLocale(design?.locale) ?? await getStorefrontLanguage();
  const t = storefrontCopy[language];
  const desktopFooter = <DesktopStoreFooter copy={t} country={market.code} />;
  const base = `/${market.code}`;
  const homeHref = marketHomePath(market.code);
  const recommendations = suggestions.length > 0 && <section aria-labelledby="product-suggestions">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="product-suggestions">{t.product.suggestions}</h2>
      <Link className="text-link" href={`${base}/products?sort=new`}>{t.seeArrivals} <ArrowRight size={15} aria-hidden /></Link>
    </div>
    <div className="card-grid">
      {suggestions.map(suggestion => <ProductCard key={suggestion.product.slug} listing={suggestion} market={market} language={language} />)}
    </div>
  </section>;
  if (design && mode === "simulation") {
    return <MasterLanding key={path} product={design} homeHref={homeHref} marketLocale={market.locale}
      desktopFooter={desktopFooter} recommendations={recommendations} />;
  }
  const landing = design ? {
    ...design,
    sampleFields: [],
    copy: {
      ...design.copy, notice: t.order.adcomboNote, simulate: "", complete: "", result: "", disclaimer: "",
      footer: [`© ${new Date().getFullYear()} DailyShop Africa. ${t.copyright}`],
    },
  } : buildCampaignLanding({
    id: listing.offer.id, slug: product.slug, listing, market, config: campaign, demo: false, language,
  });
  if (mode !== "simulation" && /simul|d[ée]mo|essayer le formulaire/i.test(landing.copy.buy)) landing.copy.buy = t.product.order;
  const prices = formatOfferPrices(listing, market);
  const images = landing.shots.filter(({ kind }) => kind !== "VIDEO").map(({ src }) => new URL(src, siteOrigin).href);
  const url = new URL(path, siteOrigin).href;

  const structuredData = mode && mode !== "simulation" && <StructuredData data={{
      "@context": "https://schema.org", "@type": "Product",
      name: productName(landing), description: landing.description, url, category: category.name,
      ...(images.length ? { image: images } : {}),
      offers: { "@type": "Offer", url, price: price / 10 ** currencyFractionDigits(market.currency), priceCurrency: market.currency },
    }} />;
  if (design && mode === "adcombo") {
    return <>
      {structuredData}
      <MasterLanding key={path} product={landing} homeHref={homeHref} marketLocale={market.locale}
        desktopFooter={desktopFooter} recommendations={recommendations} bundleCheckout={{
        submitAction: submitOrder.bind(null, market.code, product.slug, randomUUID(), mode, price, path),
        attribution,
        consent: t.order.deliveryConsent,
        submitLabel: t.order.sendOrder,
        pendingLabel: t.order.pending,
        fields: design.checkoutFields ?? { name: t.order.name, phone: t.order.phone, city: t.order.city },
        links: { help: t.helpAndContact, privacy: t.privacy, terms: t.terms },
      }} />
    </>;
  }
  const support = await getSupportCopy();
  return <>
    {structuredData}
    <MasterLanding key={path} product={landing} homeHref={homeHref} marketLocale={market.locale}
      desktopFooter={desktopFooter} recommendations={recommendations} publicPurchase={{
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
    </>} />
  </>;
}
