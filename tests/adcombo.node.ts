import assert from "node:assert/strict";
import test from "node:test";
import { adcomboCustomerIp, fetchAdcomboStatuses, sendAdcomboOrder, type AdcomboOrder } from "../src/integrations/adcombo";
import { resolveBundleOrder } from "../src/data/landing-products";
import type { Listing } from "../src/domain/catalog";
import { currencyFractionDigits } from "../src/domain/markets";

const order: AdcomboOrder = {
  offerId: 12345, reference: "internal-reference", name: "Client test", phone: "+33 6 12 34 56 78",
  city: "Ville test", country: "fr", currency: "EUR", price: 4990, quantity: 2, ip: "203.0.113.1",
  landingUrl: "https://shop.example/fr/landing/offer", termsUrl: "https://shop.example/fr/terms",
  variantId: "SKU-1", attribution: { click_id: "test-click", utm_campaign: "test-campaign" },
};
const key = "test-api-key";

test("Glowy Care bills paid units and sends the selected gifts and shipping to AdCombo", async () => {
  const market = { code: "co", currency: "COP", locale: "es-CO", name: "Colombia", delivery: "" };
  const scale = 10 ** currencyFractionDigits(market.currency);
  const listing: Listing = {
    product: { name: "Glowy Care", slug: "glowy-care-serum", categorySlug: "beauty", description: "", media: [], features: [] },
    category: { slug: "beauty", name: "Beauty", image: "" },
    offer: { id: "CO-001", provider: "ADCOMBO", externalId: "40542", adcomboApi: true },
    price: 169000 * scale, popular: false, isNew: false,
  };
  for (const [units, paid, shipping, total] of [
    [1, 1, 40000, 209000], [3, 2, 0, 338000], [5, 3, 0, 507000], [7, 4, 0, 676000], [9, 5, 0, 845000],
  ]) {
    const pack = resolveBundleOrder(market, listing, String(units));
    assert.ok(pack);
    assert.equal(pack.paid, paid);
    assert.equal(pack.gifts, units - paid);
    assert.equal(pack.shipping, shipping * scale);
    assert.equal(pack.paid * listing.price + pack.shipping, total * scale);
    const result = await sendAdcomboOrder(key, {
      ...order, offerId: 40542, country: market.code, currency: market.currency, price: listing.price,
      quantity: pack.paid, shipping: pack.shipping, comment: pack.description,
    }, async (url, options) => {
      if (String(url).endsWith("/order/check_for_duplicate/")) return Response.json({ is_duplicate: false });
      assert.ok(options?.body instanceof URLSearchParams);
      assert.equal(options.body.get("price"), "169000");
      assert.equal(options.body.get("quantity"), String(paid));
      assert.equal(options.body.get("shipment_price"), String(shipping));
      assert.ok(options.body.get("comment")?.includes(`${units} frasco`));
      return Response.json({ code: "ok", order_id: 1, is_double: false });
    });
    assert.equal(result.outcome, "submitted");
  }
  for (const invalid of [null, "", "-1", "2", "11", "3.0"]) {
    assert.equal(resolveBundleOrder(market, listing, invalid), undefined);
  }
  assert.equal(resolveBundleOrder(market, { ...listing, price: 123 }, "1"), undefined);
  assert.equal(resolveBundleOrder(market, { ...listing, offer: { ...listing.offer, externalId: "1" } }, "1"), undefined);
});

test("checks duplicates and sends the authorized offer details without credentials or customer fields in the URL", async () => {
  const request: typeof fetch = async (url, options) => {
    assert.equal(options?.method, "POST");
    assert.equal(options.redirect, "error");
    assert.ok(options.body instanceof URLSearchParams);
    const body = Object.fromEntries(options.body);
    if (String(url).endsWith("/order/check_for_duplicate/")) {
      assert.deepEqual(body, { api_key: key, offer_id: "12345", phone: "33612345678" });
      return Response.json({ is_duplicate: false });
    }
    assert.equal(String(url), "https://api.adcombo.com/order/create/");
    assert.deepEqual(body, {
      api_key: key, offer_id: "12345", phone: "33612345678", name: "Client test", city: "Ville test",
      country_code: "FR", currency: "EUR", price: "49.9", quantity: "2", ip: order.ip,
      ext_in_id: order.reference, base_url: order.landingUrl, policy_url: order.termsUrl, variant_id: "SKU-1",
      utm_campaign: "test-campaign", click_id: "test-click",
    });
    return Response.json({
      code: "ok", is_double: false, order_id: "abcabcabcabcabcabcabcabcabcabcab", async_save: true,
      warning: ["Wrong price: this price differs from the offer's price"],
    });
  };
  assert.deepEqual(await sendAdcomboOrder(key, order, request), {
    outcome: "submitted", id: "abcabcabcabcabcabcabcabcabcabcab", queued: true, warnings: ["price"],
  });
});

test("a duplicate or failed duplicate check does not dispatch an order", async () => {
  for (const [response, outcome] of [
    [Response.json({ is_duplicate: true }), "duplicate"],
    [Response.json({ unexpected: true }), "not-sent"],
    [new Response(null, { status: 503 }), "not-sent"],
  ] as const) {
    let calls = 0;
    const result = await sendAdcomboOrder(key, order, async () => { calls++; return response; });
    assert.deepEqual(result, { outcome });
    assert.equal(calls, 1);
  }
});

test("create distinguishes a duplicate, explicit refusal and ambiguous delivery without resending", async () => {
  for (const [response, outcome] of [
    [Response.json({ code: "ok", order_id: 12450, is_double: true }), "duplicate"],
    [Response.json({ code: "error" }, { status: 400 }), "rejected"],
    [Response.json({ code: "error" }, { status: 520 }), "uncertain"],
    [Response.json({ code: "ok", is_double: false }), "uncertain"],
  ] as const) {
    let calls = 0;
    const result = await sendAdcomboOrder(key, order, async () => ++calls === 1 ? Response.json({ is_duplicate: false }) : response);
    assert.deepEqual(result, { outcome });
    assert.equal(calls, 2);
  }
});

test("status parsing keeps the provider lifecycle and payout without keeping returned contact data", async () => {
  assert.deepEqual(await fetchAdcomboStatuses(key, ["123"], async (input) => {
    const url = new URL(String(input));
    assert.equal(url.pathname, "/api/v2/order/status/");
    assert.equal(url.searchParams.get("orders"), "123");
    assert.equal(url.searchParams.get("with_buyout_status"), "1");
    return Response.json({ code: "ok", data: [{
      order_id: 123, status: "confirmed", buyout_status: "hold", price: 17.5, currency_code: "USD",
      phone: "test", name: "test",
    }] });
  }), [{ id: "123", status: "confirmed", buyout: "hold", payout: 17.5, currency: "USD" }]);
});

test("client IP must be a single public address", () => {
  assert.equal(adcomboCustomerIp("1.1.1.1"), "1.1.1.1");
  assert.equal(adcomboCustomerIp("2606:4700::1"), "2606:4700::1");
  for (const ip of [null, "127.0.0.1", "10.0.0.1", "172.31.1.1", "100.127.0.1", "192.0.2.1",
    "198.51.100.1", "203.0.113.1", "fe80::1", "::1", "2001:db8::1", "::ffff:127.0.0.1", "1.1.1.1, 8.8.8.8"]) {
    assert.equal(adcomboCustomerIp(ip), undefined);
  }
});
