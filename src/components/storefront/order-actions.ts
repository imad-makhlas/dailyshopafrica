"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { claimAdcomboOrder, finishAdcomboOrder, registerManualOrder } from "@/data/d1-orders";
import { getBundleLanding, resolveBundleOrder } from "@/data/landing-products";
import { getCampaign, getListing, requireMarket } from "@/data/storefront";
import { getStorefrontCopy } from "@/data/storefront-language";
import { checkoutSchema, deliveryAddressSchema, parseAdcomboOfferId, readAttribution, type CheckoutMode, type OrderFormState } from "@/domain/order";
import { siteOrigin } from "@/domain/seo";
import { adcomboCustomerIp, sendAdcomboOrder } from "@/integrations/adcombo";
import { adcomboApiKey, checkoutMode } from "@/integrations/checkout-mode";

export async function submitOrder(
  code: string, slug: string, reference: string, mode: CheckoutMode, displayedPrice: number, pagePath: string,
  _state: OrderFormState, formData: FormData,
): Promise<OrderFormState> {
  const { order: copy } = await getStorefrontCopy();
  const [market, listing] = await Promise.all([requireMarket(code), getListing(code, slug)]);
  if (!listing) return { message: copy.unavailable };
  const currentMode = await checkoutMode(listing.offer);
  if (!currentMode) return { message: copy.notOrderable };
  if (mode !== currentMode || listing.price !== displayedPrice) return { message: copy.retry };

  const bundled = mode === "adcombo" && pagePath === `/${code}/landing/${slug}` && getBundleLanding(market, listing);
  const pack = bundled ? resolveBundleOrder(market, listing, formData.get("bundleQuantity")) : undefined;
  if ((bundled || formData.has("bundleQuantity")) && !pack) return { message: copy.retry };
  const parsed = checkoutSchema.safeParse({
    reference, name: formData.get("name"), phone: formData.get("phone"), city: formData.get("city"),
    quantity: pack?.paid ?? formData.get("quantity"),
  });
  if (!parsed.success) return { message: copy.invalid };

  const { quantity, name, phone, city } = parsed.data;
  const attribution = formData.get("attributionConsent") === "on" ? readAttribution((key) => formData.get(key)) : {};
  const order = {
    quantity, offerId: listing.offer.id, unitPrice: listing.price, currency: market.currency,
    attribution: Object.keys(attribution).length ? attribution : undefined,
  };
  const confirmation = `/${code}/confirmation?ref=${reference}`;
  if (currentMode === "simulation") redirect(confirmation);

  if (mode === "adcombo") {
    const key = adcomboApiKey();
    const offerId = parseAdcomboOfferId(listing.offer.externalId);
    const ip = adcomboCustomerIp((await headers()).get("cf-connecting-ip"));
    if (!key || !offerId || !ip) return { message: copy.adcomboUnavailable };
    const productPath = `/${market.code}/products/${listing.product.slug}`;
    const campaignPrefix = `/${market.code}/landing/`;
    const campaignSlug = pagePath.startsWith(campaignPrefix) ? pagePath.slice(campaignPrefix.length) : "";
    const campaign = /^[a-z0-9-]{1,100}$/.test(campaignSlug) ? await getCampaign(market.code, campaignSlug) : undefined;
    const landingPath = pack || campaign?.listing.offer.id === listing.offer.id || pagePath === `/${market.code}/checkout/${listing.product.slug}`
      ? pagePath : productPath;
    const claim = await claimAdcomboOrder(reference, order, landingPath, pack);
    if (claim === "conflict") return { message: copy.retry };
    if (claim === "claimed") {
      const result = await sendAdcomboOrder(key, {
        offerId, reference, name, phone, city, ip, quantity, price: listing.price,
        shipping: pack?.shipping, comment: pack?.description,
        country: market.code, currency: market.currency, variantId: listing.offer.adcomboVariantId,
        landingUrl: new URL(landingPath, siteOrigin).href,
        termsUrl: new URL(`/${market.code}/terms`, siteOrigin).href,
        attribution: order.attribution,
      });
      try {
        await finishAdcomboOrder(reference, result);
      } catch {
        // The reserved reference remains locked after a failed receipt write.
        console.error("dailyshop.adcombo.receipt_write_failed", { reference });
      }
    }
    redirect(confirmation);
  }

  const address = deliveryAddressSchema.safeParse(formData.get("address"));
  if (!address.success) return { message: copy.invalidDelivery };
  const saved = await registerManualOrder(reference, order, {
    fullName: name, phone, city, address: address.data, productName: listing.product.name,
    externalOfferId: listing.offer.externalId,
  });
  if (saved?.offerId !== order.offerId || !["AWAITING_MANUAL_SUBMISSION", "SUBMITTED", "CANCELLED"].includes(saved.status)) {
    return { message: copy.retry };
  }
  redirect(confirmation);
}
