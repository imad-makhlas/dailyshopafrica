import "server-only";
import { isIP } from "node:net";
import { z } from "zod";
import { currencyFractionDigits } from "@/domain/markets";
import { attributionFields, type Attribution } from "@/domain/order";

const api = "https://api.adcombo.com";
const timeoutMs = 8_000;
const orderId = z.union([
  z.number().int().positive().max(Number.MAX_SAFE_INTEGER).transform(String),
  z.string().regex(/^[A-Za-z0-9_-]{1,100}$/),
]);
const receipt = z.object({
  code: z.literal("ok"), order_id: orderId, is_double: z.boolean(),
  async_save: z.boolean().optional(), warning: z.array(z.string()).optional(),
});
const statusValue = z.string().regex(/^[a-zA-Z0-9_-]{1,40}$/);
const statusResponse = z.object({
  code: z.literal("ok"),
  data: z.array(z.object({
    order_id: orderId, status: statusValue, buyout_status: statusValue.optional(),
    price: z.number(), currency_code: z.string().regex(/^[A-Z]{3}$/),
  })),
});
const reservedIpv4 = /^(?:0\.|10\.|127\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.(?:168\.|0\.[02]\.)|198\.(?:1[89]\.|51\.100\.)|203\.0\.113\.|(?:22[4-9]|23\d|24\d|25[0-5])\.)/;

export function adcomboCustomerIp(value: string | null) {
  const address = value?.trim();
  if (!address) return;
  const version = isIP(address);
  if (version === 4 && !reservedIpv4.test(address)) return address;
  if (version === 6 && /^[23]/.test(address) && !/^2001:0?db8:/i.test(address) && !address.includes("%")) return address;
}

export type AdcomboWarning = "price" | "shipping" | "terms" | "other";
export type AdcomboSubmission =
  | { outcome: "submitted"; id: string; queued: boolean; warnings: AdcomboWarning[] }
  | { outcome: "duplicate" | "not-sent" | "rejected" | "uncertain" };

export type AdcomboOrder = {
  offerId: number; reference: string; name: string; phone: string; city: string;
  country: string; currency: string; price: number; quantity: number; ip: string;
  shipping?: number; comment?: string;
  landingUrl: string; termsUrl: string; variantId?: string; attribution?: Attribution;
};

function warningCode(warning: string): AdcomboWarning {
  if (warning.startsWith("Wrong price")) return "price";
  if (warning.startsWith("Wrong shipment")) return "shipping";
  if (warning.startsWith("Need to add terms")) return "terms";
  return "other";
}

export async function sendAdcomboOrder(key: string, order: AdcomboOrder, request: typeof fetch = fetch): Promise<AdcomboSubmission> {
  const form = new URLSearchParams({
    api_key: key, offer_id: String(order.offerId), phone: order.phone.replace(/\D/g, ""),
  });
  const post = (path: string, body: URLSearchParams) => request(api + path, {
    method: "POST", body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(timeoutMs),
  });

  try {
    const response = await post("/order/check_for_duplicate/", form);
    if (!response.ok) return { outcome: "not-sent" };
    const check = z.object({ is_duplicate: z.boolean() }).parse(await response.json());
    if (check.is_duplicate) return { outcome: "duplicate" };
  } catch {
    return { outcome: "not-sent" };
  }

  const scale = 10 ** currencyFractionDigits(order.currency);
  const price = (order.price / scale).toString();
  for (const [key, value] of Object.entries({
    name: order.name, city: order.city, country_code: order.country.toUpperCase(), currency: order.currency,
    price, quantity: String(order.quantity), ip: order.ip, ext_in_id: order.reference,
    base_url: order.landingUrl, policy_url: order.termsUrl,
  })) form.set(key, value);
  if (order.variantId) form.set("variant_id", order.variantId);
  if (order.shipping !== undefined) form.set("shipment_price", String(order.shipping / scale));
  if (order.comment) form.set("comment", order.comment);
  for (const field of attributionFields) {
    const value = order.attribution?.[field];
    if (value) form.set(field, value);
  }

  try {
    // The documented non-v2 endpoint accepts POST, keeping order data out of the URL.
    const response = await post("/order/create/", form);
    const data: unknown = await response.json();
    if (response.status === 400 || response.status === 401) {
      if (z.object({ code: z.literal("error") }).safeParse(data).success) return { outcome: "rejected" };
    }
    const saved = receipt.safeParse(data);
    if (!response.ok || !saved.success) return { outcome: "uncertain" };
    if (saved.data.is_double) return { outcome: "duplicate" };
    return { outcome: "submitted", id: saved.data.order_id, queued: saved.data.async_save === true,
      warnings: [...new Set(saved.data.warning?.map(warningCode))] };
  } catch {
    return { outcome: "uncertain" };
  }
}

export type AdcomboStatus = {
  id: string; status: string; buyout?: string; payout: number; currency: string;
};

export async function fetchAdcomboStatuses(key: string, ids: string[], request: typeof fetch = fetch): Promise<AdcomboStatus[]> {
  if (!ids.length) return [];
  const url = new URL("/api/v2/order/status/", api);
  url.search = new URLSearchParams({ api_key: key, orders: ids.join(","), with_buyout_status: "1" }).toString();
  const response = await request(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error("AdCombo status request failed.");
  return statusResponse.parse(await response.json()).data.map(({ order_id, status, buyout_status, price, currency_code }) => ({
    id: order_id, status, buyout: buyout_status, payout: price, currency: currency_code,
  }));
}
