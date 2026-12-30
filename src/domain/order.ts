import { z } from "zod";
import type { Listing } from "./catalog";

export const attributionFields = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
  "click_id", "campaign_id", "adset_id", "ad_id", "subacc", "subacc2", "subacc3", "subacc4"] as const;
export type Attribution = Partial<Record<(typeof attributionFields)[number], string>>;

export function readAttribution(read: (key: string) => unknown): Attribution {
  const attribution: Attribution = {};
  for (const key of attributionFields) {
    const value = z.string().trim().min(1).max(120).regex(/^[\p{L}\p{N} _./:+-]+$/u).safeParse(read(key));
    if (value.success) attribution[key] = value.data;
  }
  return attribution;
}

export const maxOrderQuantity = 5;
export const orderQuantitySchema = z.coerce.number().int().min(1).max(maxOrderQuantity);

export const checkoutSchema = z.object({
  reference: z.uuid(),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[0-9][0-9 .-]{6,19}$/).refine((value) => {
    const length = value.replace(/\D/g, "").length;
    return length >= 8 && length <= 15;
  }),
  city: z.string().trim().min(2).max(100),
  quantity: orderQuantitySchema,
});

export const deliveryAddressSchema = z.string().trim().min(1).max(250);

export function isManualCodinafrica(offer: Listing["offer"]) {
  return offer.provider === "CODINAFRICA" && offer.manualFulfillment === true;
}

export type CheckoutMode = "simulation" | "codinafrica" | "adcombo";

export function parseAdcomboOfferId(value: string) {
  if (!/^[0-9]{1,10}$/.test(value)) return;
  const id = Number(value);
  if (id > 0 && id <= 2147483647) return id;
}

export function manualOrderSource(reference: string) {
  return `DailyShop Africa · ${reference}`;
}

export type OrderFormState = { message?: string };
