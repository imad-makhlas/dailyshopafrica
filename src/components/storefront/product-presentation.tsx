import { randomUUID } from "node:crypto";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MasterLanding } from "@/components/landing/master-landing";
import { productName, type LandingProduct } from "@/components/landing/types";
import { ProductCard } from "@/components/storefront/cards";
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
  const landing: LandingProduct = design ? { ...design } : buildCampaignLanding({
    id: listing.offer.id, slug: product.slug, listing, market, config: campaign, demo: false, language,
  });
  const simulated = mode === "simulation";
  const manual = mode === "codinafrica";
  if (simulated) landing.confirmation = undefined;
  landing.sampleFields = [];
  landing.footerLinks = { help: t.helpAndContact, privacy: t.privacy, terms: t.terms };
  landing.copy = {
    ...landing.copy,
    notice: simulated ? t.order.previewNote : manual ? t.order.deliveryNote : t.order.adcomboNote,
    buy: !simulated && /simul|d[ée]mo|essayer le formulaire/i.test(landing.copy.buy) ? t.product.order : landing.copy.buy,
    simulate: "", complete: "", result: "", disclaimer: "",
    footer: [`© ${new Date().getFullYear()} DailyShop Africa. ${t.copyright}`],
  };
  if (!landing.faq) {
    const support = await getSupportCopy();
    landing.faq = {
      nav: t.helpAndContact, heading: { text: t.helpAndContact },
      entries: [
        ...(market.delivery ? [[t.homeSections.deliveryTerms, market.delivery] as const] : []),
        [t.homeSections.payment, landing.payment || support.paymentDetails],
        [support.confirmation, support.confirmationDetails],
      ],
    };
  }
  const prices = formatOfferPrices(listing, market);
  const images = landing.shots.filter(({ kind }) => kind !== "VIDEO").map(({ src }) => new URL(src, siteOrigin).href);
  const url = new URL(path, siteOrigin).href;

  const structuredData = mode && mode !== "simulation" && <StructuredData data={{
      "@context": "https://schema.org", "@type": "Product",
      name: design ? productName(landing) : product.name, description: landing.description, url, category: category.name,
      ...(images.length ? { image: images } : {}),
      offers: { "@type": "Offer", url, price: price / 10 ** currencyFractionDigits(market.currency), priceCurrency: market.currency },
    }} />;
  return <>
    {structuredData}
    <MasterLanding key={path} product={landing} homeHref={homeHref} marketLocale={market.locale}
      desktopFooter={desktopFooter} recommendations={recommendations}
      galleryExtras={!design && <FavoriteButton href={`${base}/products/${product.slug}`} name={product.name} copy={t.mobileHome} />}
      unavailableOffer={!mode ? {
        unavailable: t.order.notOrderable, perUnit: t.product.perUnit, previousPrice: prices.previousPrice, help: t.helpAndContact,
      } : undefined}
      bundleCheckout={mode ? {
        submitAction: submitOrder.bind(null, market.code, product.slug, randomUUID(), mode, price, path),
        quantityField: design ? "bundleQuantity" : "quantity",
        attribution,
        consent: simulated ? t.order.consent : t.order.deliveryConsent,
        submitLabel: simulated ? t.order.submit : t.order.sendOrder,
        pendingLabel: t.order.pending,
        fields: landing.checkoutFields ?? {
          name: t.order.name, phone: t.order.phone, city: t.order.city, address: manual ? t.order.address : undefined,
        },
        links: landing.footerLinks,
      } : undefined}
      supportingContent={(!design || !mode) && <section id="product-help">
        {campaign?.details && campaign.preview?.specifications.length ? <><h2>{t.product.details}</h2><p>{campaign.details}</p></> : null}
        <Link className="text-link" href={`${base}/contact`}>{t.contact} <ArrowRight size={15} aria-hidden /></Link>
      </section>} />
  </>;
}
