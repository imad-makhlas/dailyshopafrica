"use server";

import { redirect } from "next/navigation";
import { getDb, usesMongo } from "@/data/db";
import { getListing, requireMarket } from "@/data/storefront";
import { checkoutSchema, readAttribution, type OrderFormState } from "@/domain/order";
import { simulateConversion } from "@/integrations/affiliate";

export async function submitOrder(code: string, slug: string, _state: OrderFormState, formData: FormData): Promise<OrderFormState> {
  const parsed = checkoutSchema.safeParse({
    reference: formData.get("reference"), name: formData.get("name"),
    phone: formData.get("phone"), city: formData.get("city"), quantity: formData.get("quantity"),
  });
  if (!parsed.success) return { message: "Vérifiez les champs, notamment le numéro de téléphone (8 à 15 chiffres) et la quantité." };
  const [market, listing] = await Promise.all([requireMarket(code), getListing(code, slug)]);
  if (!listing) return { message: "Ce produit est indisponible dans ce pays." };
  const { reference, quantity } = parsed.data;
  const attribution = formData.get("attributionConsent") === "on" ? readAttribution((key) => formData.get(key)) : {};
  const conversion = simulateConversion(listing.offer.provider, {
    reference, quantity, market: code, externalOfferId: listing.offer.externalId,
  });

  if (usesMongo()) {
    const order = await getDb().order.upsert({
      where: { reference }, update: {},
      create: {
        reference, quantity, status: conversion.status, offerId: listing.offer.id, unitPrice: listing.price,
        currency: market.currency, ...(Object.keys(attribution).length ? { attribution } : {}),
      },
    });
    if (order.offerId !== listing.offer.id) return { message: "Actualisez la page et essayez de nouveau." };
  }
  redirect(`/${code}/confirmation?ref=${reference}`);
}
