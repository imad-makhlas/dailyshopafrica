import "server-only";
import { hasAdminSession } from "@/admin/access";
import type { Attribution } from "@/domain/order";
import type { Market } from "@/domain/markets";
import type { AdcomboStatus, AdcomboSubmission, AdcomboWarning } from "@/integrations/adcombo";
import { getD1 } from "./d1";

type NewOrder = {
  offerId: string; unitPrice: number; currency: string; quantity: number; attribution?: Attribution;
};

export type OrderStatus = "AWAITING_MANUAL_SUBMISSION" | "SUBMITTED" | "CANCELLED"
  | "ADCOMBO_SENDING" | "ADCOMBO_UNCERTAIN" | "ADCOMBO_DUPLICATE" | "ADCOMBO_NOT_SENT" | "ADCOMBO_REJECTED";
// Older databases can still contain records from the former test checkout.
const visibleOrder = "o.status <> 'MOCK_ACCEPTED'";
type NewDelivery = { fullName: string; phone: string; city: string; address: string; productName: string; externalOfferId: string };

type AdcomboDetails = {
  provider: "ADCOMBO"; landingPath?: string; queued?: boolean; warnings?: AdcomboWarning[];
  gifts?: number; shipping?: number;
  status?: string; buyout?: string; payout?: number; currency?: string; checkedAt?: string;
};

export async function claimAdcomboOrder(reference: string, order: NewOrder, landingPath: string,
  pack?: { gifts: number; shipping: number }) {
  const db = getD1();
  const { offerId, unitPrice, currency, quantity, attribution } = order;
  const [claim, current] = await db.batch<{ offerId: string; reference?: string; provider?: string }>([
    db.prepare(`
      INSERT INTO orders (reference, offerId, status, unitPrice, currency, quantity, attribution, createdAt, affiliateDetails)
      SELECT ?, id, 'ADCOMBO_SENDING', ?, ?, ?, ?, ?, ? FROM offers WHERE id = ?
      ON CONFLICT(reference) DO NOTHING RETURNING reference
    `).bind(reference, unitPrice, currency, quantity, attribution ? JSON.stringify(attribution) : null, new Date().toISOString(),
      JSON.stringify({ provider: "ADCOMBO", landingPath, gifts: pack?.gifts, shipping: pack?.shipping } satisfies AdcomboDetails), offerId),
    db.prepare(`
      SELECT offerId, json_extract(affiliateDetails, '$.provider') AS provider FROM orders WHERE reference = ?
    `).bind(reference),
  ]);
  if (claim.results.length) return "claimed";
  const existing = current.results[0];
  return existing?.offerId === offerId && existing.provider === "ADCOMBO" ? "existing" : "conflict";
}

export async function finishAdcomboOrder(reference: string, result: AdcomboSubmission) {
  const statuses = {
    submitted: "SUBMITTED", duplicate: "ADCOMBO_DUPLICATE", "not-sent": "ADCOMBO_NOT_SENT",
    rejected: "ADCOMBO_REJECTED", uncertain: "ADCOMBO_UNCERTAIN",
  } satisfies Record<AdcomboSubmission["outcome"], OrderStatus>;
  const submitted = result.outcome === "submitted" ? result : undefined;
  const details: AdcomboDetails = { provider: "ADCOMBO", queued: submitted?.queued, warnings: submitted?.warnings };
  await getD1().prepare(`
    UPDATE orders SET status = ?, externalOrderId = ?, affiliateDetails = json_patch(affiliateDetails, ?)
    WHERE reference = ? AND status = 'ADCOMBO_SENDING'
  `).bind(statuses[result.outcome], submitted?.id ?? null, JSON.stringify(details), reference).run();
}

export async function readAdcomboOrderIds() {
  if (!(await hasAdminSession())) return [];
  const { results } = await getD1().prepare(`
    SELECT DISTINCT externalOrderId FROM orders
    WHERE status = 'SUBMITTED' AND externalOrderId IS NOT NULL AND json_extract(affiliateDetails, '$.provider') = 'ADCOMBO'
    ORDER BY json_extract(affiliateDetails, '$.checkedAt'), createdAt DESC LIMIT 50
  `).all<{ externalOrderId: string }>();
  return results.map(({ externalOrderId }) => externalOrderId);
}

export async function saveAdcomboStatuses(statuses: AdcomboStatus[], checkedAt: string) {
  if (!statuses.length || !(await hasAdminSession())) return;
  const db = getD1();
  await db.batch(statuses.map(({ id, ...values }) => db.prepare(`
    UPDATE orders SET affiliateDetails = json_patch(affiliateDetails, ?)
    WHERE externalOrderId = ? AND status = 'SUBMITTED' AND json_extract(affiliateDetails, '$.provider') = 'ADCOMBO'
      AND coalesce(json_extract(affiliateDetails, '$.checkedAt'), '') <= ?
  `).bind(JSON.stringify({ ...values, checkedAt, queued: false }), id, checkedAt)));
}

export async function registerManualOrder(reference: string, order: NewOrder, delivery: NewDelivery) {
  const db = getD1();
  const { offerId, unitPrice, currency, quantity, attribution } = order;
  const [, , current] = await db.batch<{ offerId: string; status: OrderStatus }>([
    db.prepare(`
      INSERT INTO orders (reference, offerId, status, unitPrice, currency, quantity, attribution, createdAt)
      SELECT ?, id, 'AWAITING_MANUAL_SUBMISSION', ?, ?, ?, ?, ? FROM offers WHERE id = ?
      ON CONFLICT(reference) DO NOTHING
    `).bind(reference, unitPrice, currency, quantity, attribution ? JSON.stringify(attribution) : null, new Date().toISOString(), offerId),
    db.prepare(`
      INSERT INTO orderDeliveryDetails (reference, fullName, phone, city, address, productName, externalOfferId)
      SELECT reference, ?, ?, ?, ?, ?, ? FROM orders
      WHERE reference = ? AND offerId = ? AND status = 'AWAITING_MANUAL_SUBMISSION'
      ON CONFLICT(reference) DO NOTHING
    `).bind(delivery.fullName, delivery.phone, delivery.city, delivery.address,
      delivery.productName, delivery.externalOfferId, reference, offerId),
    db.prepare(`
      SELECT o.offerId, o.status FROM orders o WHERE o.reference = ? AND ${visibleOrder}
        AND coalesce(json_extract(o.affiliateDetails, '$.provider'), '') <> 'ADCOMBO'
    `).bind(reference),
  ]);
  return current.results[0];
}

export async function closeManualOrder(reference: string, status: "SUBMITTED" | "CANCELLED", externalOrderId?: string) {
  if (!(await hasAdminSession())) return false;
  const db = getD1();
  const [update] = await db.batch([
    db.prepare(`
      UPDATE orders SET status = ?, externalOrderId = ? WHERE reference = ? AND status = 'AWAITING_MANUAL_SUBMISSION'
    `).bind(status, externalOrderId ?? null, reference),
    db.prepare(`
      DELETE FROM orderDeliveryDetails WHERE reference = ? AND EXISTS (
        SELECT 1 FROM orders WHERE reference = ? AND status IN ('SUBMITTED', 'CANCELLED')
      )
    `).bind(reference, reference),
  ]);
  return update.meta.changes > 0;
}

export async function readOrderInMarket(reference: string, marketCode: string) {
  return await getD1().prepare(`
    SELECT o.status, json_extract(o.affiliateDetails, '$.provider') AS provider FROM orders o JOIN offers f ON f.id = o.offerId
    WHERE o.reference = ? AND f.marketCode = ? AND ${visibleOrder}
  `).bind(reference, marketCode).first<{ status: OrderStatus; provider: "ADCOMBO" | null }>();
}

const pendingManualOrders = `
    SELECT d.fullName, d.phone, d.city, d.address, d.productName, d.externalOfferId,
      o.reference, o.quantity, o.unitPrice, o.currency, m.code AS marketCode, m.name AS marketName
    FROM orderDeliveryDetails d JOIN orders o ON o.reference = d.reference
    JOIN offers f ON f.id = o.offerId JOIN markets m ON m.code = f.marketCode
    WHERE o.status = 'AWAITING_MANUAL_SUBMISSION'
`;
type ManualOrder = NewDelivery & Pick<NewOrder, "quantity" | "unitPrice" | "currency"> & {
  reference: string; marketCode: string; marketName: string;
};

export async function readManualOrder(reference: string) {
  if (!(await hasAdminSession())) return null;
  return await getD1().prepare(pendingManualOrders + " AND o.reference = ?").bind(reference).first<ManualOrder>();
}

export async function readManualOrdersForExport(marketCode: string) {
  if (!(await hasAdminSession())) return [];
  const { results } = await getD1().prepare(pendingManualOrders + " AND m.code = ? ORDER BY o.createdAt, o.reference")
    .bind(marketCode).all<ManualOrder>();
  return results;
}

type RecentOrderRow = Pick<NewOrder, "quantity" | "unitPrice" | "currency"> & {
  reference: string; status: OrderStatus; externalOrderId: string | null; productName: string; createdAt: string; marketCode: string; marketName: string;
  locale: string; marketCurrency: string; delivery: string; affiliateDetails: string | null;
};

export async function readRecentOrders() {
  const { results } = await getD1().prepare(`
    SELECT o.reference, o.quantity, o.unitPrice, o.currency, o.status, o.externalOrderId, o.affiliateDetails, o.createdAt, p.name AS productName,
      m.code AS marketCode, m.name AS marketName, m.locale, m.currency AS marketCurrency, m.delivery
    FROM orders o JOIN offers f ON f.id = o.offerId
    JOIN products p ON p.slug = f.productSlug JOIN markets m ON m.code = f.marketCode
    WHERE ${visibleOrder}
    ORDER BY (o.status = 'AWAITING_MANUAL_SUBMISSION') DESC, o.createdAt DESC LIMIT 50
  `).all<RecentOrderRow>();
  return results.map(({ marketCode, marketName, locale, marketCurrency, delivery, createdAt, affiliateDetails, ...order }) => ({
    ...order,
    createdAt: new Date(createdAt),
    adcombo: affiliateDetails ? JSON.parse(affiliateDetails) as AdcomboDetails : null,
    market: { code: marketCode, name: marketName, locale, currency: marketCurrency, delivery } satisfies Market,
  }));
}
