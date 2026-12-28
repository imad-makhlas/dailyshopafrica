import "server-only";
import type { Attribution } from "@/domain/order";
import type { Market } from "@/domain/markets";
import { getD1 } from "./d1";

type NewOrder = {
  offerId: string; status: "MOCK_ACCEPTED"; unitPrice: number; currency: string; quantity: number; attribution?: Attribution;
};

export async function saveMockOrder(reference: string, order: NewOrder) {
  const db = getD1();
  const { offerId, status, unitPrice, currency, quantity, attribution } = order;
  const [, saved] = await db.batch<{ offerId: string }>([
    db.prepare(`
      INSERT INTO orders (reference, offerId, status, unitPrice, currency, quantity, attribution, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(reference) DO NOTHING
    `).bind(reference, offerId, status, unitPrice, currency, quantity, attribution ? JSON.stringify(attribution) : null, new Date().toISOString()),
    db.prepare("SELECT offerId FROM orders WHERE reference = ?").bind(reference),
  ]);
  return saved.results[0];
}

export async function orderExistsInMarket(reference: string, marketCode: string) {
  return Boolean(await getD1().prepare(`
    SELECT 1 FROM orders o JOIN offers f ON f.id = o.offerId WHERE o.reference = ? AND f.marketCode = ?
  `).bind(reference, marketCode).first());
}

type RecentOrderRow = Pick<NewOrder, "quantity" | "unitPrice" | "currency" | "status"> & {
  reference: string; productName: string; createdAt: string; marketCode: string; marketName: string;
  locale: string; marketCurrency: string; delivery: string;
};

export async function readRecentOrders() {
  const { results } = await getD1().prepare(`
    SELECT o.reference, o.quantity, o.unitPrice, o.currency, o.status, o.createdAt, p.name AS productName,
      m.code AS marketCode, m.name AS marketName, m.locale, m.currency AS marketCurrency, m.delivery
    FROM orders o JOIN offers f ON f.id = o.offerId
    JOIN products p ON p.slug = f.productSlug JOIN markets m ON m.code = f.marketCode
    ORDER BY o.createdAt DESC LIMIT 50
  `).all<RecentOrderRow>();
  return results.map(({ marketCode, marketName, locale, marketCurrency, delivery, createdAt, ...order }) => ({
    ...order,
    createdAt: new Date(createdAt),
    market: { code: marketCode, name: marketName, locale, currency: marketCurrency, delivery } satisfies Market,
  }));
}
