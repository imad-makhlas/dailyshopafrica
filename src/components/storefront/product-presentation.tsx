import { randomUUID } from "node:crypto";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CircleHelp, CreditCard, Gift, Info, Package, Plus, Sparkles, Truck } from "lucide-react";
import { ProductCard } from "@/components/storefront/cards";
import { OrderForm } from "@/components/storefront/order-form";
import { ProductMedia } from "@/components/storefront/product-media";
import { ProductPageShell } from "./product-page-shell";
import { ProductThemeFrame } from "@/components/storefront/product-theme-frame";
import { StructuredData } from "@/components/storefront/structured-data";
import { getProductSuggestions } from "@/data/storefront";
import { getStorefrontCopy } from "@/data/storefront-language";
import type { Campaign, Listing } from "@/domain/catalog";
import { currencyFractionDigits, formatOfferPrices, type Market } from "@/domain/markets";
import type { Attribution } from "@/domain/order";
import { productPalette } from "@/domain/product-theme";
import { siteOrigin } from "@/domain/seo";
import { checkoutMode } from "@/integrations/checkout-mode";
import { OfferPrice } from "./offer-price";
import { FavoriteButton } from "./mobile-favorites";
import { OrderLink } from "./order-link";
import { getSupportCopy } from "./store-info";
import styles from "./product-presentation.module.css";

const benefitIcons = [Package, Sparkles, Gift];
const standardPalette = productPalette("catalogue", "#234b3e", {
  background: "#ffffff",
  surface: "#ffffff",
  gradientStart: "#ffffff",
  gradientEnd: "#ffffff",
});

function summary(description: string) {
  if (description.length <= 220) return description;
  return description.slice(0, 217).replace(/\s+\S*$/, "") + "…";
}

export async function ProductPresentation({ listing, market, campaign, path, attribution }: {
  listing: Listing; market: Market; campaign?: Campaign; path: string; attribution: Attribution;
}) {
  const { product, category, price } = listing;
  const [suggestions, t, mode, support] = await Promise.all([
    getProductSuggestions(market.code, product.slug, category.slug), getStorefrontCopy(), checkoutMode(listing.offer),
    getSupportCopy(),
  ]);
  const base = `/${market.code}`;
  const description = campaign?.intro ?? summary(product.description);
  const details = campaign?.details || (description !== product.description ? product.description : undefined);
  const features = campaign?.benefits?.length ? campaign.benefits : product.features;
  const campaignMedia = campaign?.media ?? [];
  const media = campaignMedia.some(({ kind }) => kind === "IMAGE") ? campaignMedia
    : [...new Map([...product.media, ...campaignMedia].map((item) => [item.src, item])).values()];
  const previewPhoto = media.find(({ kind }) => kind === "IMAGE");
  const primary = campaign && product.media.find(({ kind }) => kind === "IMAGE");
  const savedColor = primary?.themeColor ?? previewPhoto?.photoColor
    ?? (previewPhoto?.src === primary?.src ? primary?.photoColor : undefined);
  const overrides = { background: campaign?.background, foreground: campaign?.foreground, ...campaign?.theme };
  const automatic = campaign && previewPhoto && !savedColor
    ? { src: previewPhoto.src, category: product.categorySlug, overrides } : undefined;
  const palette = campaign
    ? productPalette(product.categorySlug, savedColor ?? (automatic ? "#596a5f" : undefined), overrides)
    : standardPalette;
  const prices = formatOfferPrices(listing, market);
  const discount = listing.previousPrice && listing.previousPrice > price
    ? Math.floor(100 * (listing.previousPrice - price) / listing.previousPrice) : 0;
  const productUrl = new URL(path, siteOrigin).href;
  const actionLabel = campaign?.actionLabel && (mode === "simulation" || !/simul|d[ée]mo|essayer le formulaire/i.test(campaign.actionLabel))
    ? campaign.actionLabel : t.product.order;
  const campaignClass = campaign?.layout === "FEATURE" ? "campaign-feature" : campaign ? "campaign-editorial" : "";
  const buttonClass = campaign && !campaign.theme?.button && !campaign.theme?.hover ? styles.autoButton : "";
  const content = <ProductThemeFrame className={`${styles.page} ${campaignClass} ${buttonClass}`} palette={palette} automatic={automatic}
    layout={campaign?.layout ?? "STANDARD"} font={campaign?.font} motion={campaign?.motion}>
    {mode && mode !== "simulation" && <StructuredData data={{
      "@context": "https://schema.org", "@type": "Product", name: product.name, description: product.description,
      url: productUrl, category: category.name,
      ...(previewPhoto && { image: media.filter(({ kind }) => kind === "IMAGE").map(({ src }) => new URL(src, siteOrigin).href) }),
      offers: {
        "@type": "Offer",
        url: productUrl,
        price: price / 10 ** currencyFractionDigits(market.currency),
        priceCurrency: market.currency,
      },
    }} />}
    <div className={`product-page-shell ${styles.hero}`}>
      <div className={styles.heroMedia}>
        <ProductMedia media={media} copy={t.product}>
          <FavoriteButton href={`${base}/products/${product.slug}`} name={product.name} copy={t.mobileHome} />
          {discount > 0 && <span className={styles.discount}>−{discount}%</span>}
        </ProductMedia>
      </div>
      <header className={styles.heroCopy}>
        <p className={styles.eyebrow}>{campaign && <span>{product.name} · </span>}{category.name}</p>
        <h1>{campaign?.title ?? product.name}</h1>
        {campaign?.subtitle && <p className={styles.subtitle}>{campaign.subtitle}</p>}
        <p className={styles.intro}>{description}</p>
        <p className={`${styles.price} detail-price`}><OfferPrice {...prices} labels={t.pricing} /></p>
        {mode ? <OrderLink label={actionLabel} price={prices.price} unit={t.order.unitPrice} />
          : <p className={styles.unavailable}><Info size={17} aria-hidden />{t.order.notOrderable}</p>}
      </header>
    </div>

    {features.length > 0 && <div className={styles.benefitStrip}>
      <ul className={`product-page-shell ${styles.benefits}`} aria-label={t.product.highlights}
        data-compact={features.length <= 3 && features.every(feature => feature.length <= 50) || undefined}>
        {features.map((feature, index) => {
          const [label, note] = feature.split("|", 2).map((part) => part.trim());
          const Icon = benefitIcons[index % benefitIcons.length];
          return <li key={`${index}-${feature}`}><Icon size={34} strokeWidth={1.45} aria-hidden />
            <div><strong>{label}</strong>{note && <p>{note}</p>}</div>
          </li>;
        })}
      </ul>
    </div>}

    <div className={styles.detailsAndOrder}>
      <div className={`product-page-shell ${styles.conversion}`} data-mobile-order={campaign?.mobileOrder}>
        <section className={styles.details} aria-labelledby="product-details">
          <h2 id="product-details">{t.product.details}</h2>
          {details && <p>{details}</p>}
          <div className={styles.productSummary}>
            {previewPhoto && <div className={styles.summaryPhoto}>
              <Image src={previewPhoto.src} alt="" fill sizes="90px" />
            </div>}
            <div><h3>{product.name}</h3><p>{prices.price} {t.product.perUnit}</p></div>
          </div>
        </section>
        {mode && <section id="commande" tabIndex={-1} className={styles.order} aria-labelledby="product-order">
          <h2 id="product-order">{t.product.orderHeading}</h2>
          <p className={styles.orderPrice}>{prices.price} {t.product.perUnit}</p>
          <OrderForm market={market} unitPrice={price} slug={product.slug} reference={randomUUID()} attribution={attribution}
            copy={t.order} mode={mode} pagePath={path} embedded />
        </section>}
      </div>
    </div>
    <section className={styles.support} aria-labelledby="product-help">
      <div className="product-page-shell">
        <h2 id="product-help">{t.helpAndContact}</h2>
        {market.delivery && <details>
          <summary><Truck aria-hidden />{t.homeSections.deliveryTerms}<Plus aria-hidden /></summary>
          <p>{market.delivery}</p>
        </details>}
        <details>
          <summary><CreditCard aria-hidden />{t.homeSections.payment}<Plus aria-hidden /></summary>
          <p>{support.paymentDetails}</p>
        </details>
        <Link href={`${base}/contact`}><CircleHelp aria-hidden />{t.contact}<ArrowRight aria-hidden /></Link>
      </div>
    </section>
    {suggestions.length > 0 && <section className={styles.suggestions} aria-labelledby="product-suggestions">
      <div className="product-page-shell">
        <div className={styles.suggestionsHeading}>
          <h2 id="product-suggestions">{t.product.suggestions}</h2>
          <Link className="text-link" href={`${base}/products?sort=new`}>{t.seeArrivals} <ArrowRight size={15} aria-hidden /></Link>
        </div>
        <div className="card-grid">
          {suggestions.map((suggestion) => <ProductCard key={suggestion.product.slug} listing={suggestion} market={market} />)}
        </div>
      </div>
    </section>}
  </ProductThemeFrame>;
  return <ProductPageShell market={market}>{content}</ProductPageShell>;
}
