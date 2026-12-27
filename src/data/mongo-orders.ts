import "server-only";
import { MongoServerError } from "mongodb";
import type { Attribution } from "@/domain/order";
import type { Market } from "@/domain/markets";
import { getMongoDb } from "./mongo";

type StoredOrder = {
  _id: string;
  offerId: string;
  status: "MOCK_ACCEPTED";
  unitPrice: number;
  currency: string;
  quantity: number;
  attribution?: Attribution | null;
  createdAt: Date;
};

function orders() {
  return getMongoDb().collection<StoredOrder>("Order");
}

export async function saveMockOrder(reference: string, order: Omit<StoredOrder, "_id" | "createdAt">) {
  const collection = orders();
  try {
    return await collection.findOneAndUpdate(
      { _id: reference },
      { $setOnInsert: { ...order, createdAt: new Date() } },
      { upsert: true, returnDocument: "after", projection: { offerId: 1 } },
    );
  } catch (error) {
    if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    return collection.findOne({ _id: reference }, { projection: { offerId: 1 } });
  }
}

export async function orderExistsInMarket(reference: string, marketCode: string) {
  const order = await orders().findOne({ _id: reference }, { projection: { offerId: 1 } });
  if (!order) return false;
  const offer = await getMongoDb().collection<{ _id: string; marketCode: string }>("Offer")
    .findOne({ _id: order.offerId, marketCode }, { projection: { _id: 1 } });
  return Boolean(offer);
}

type RecentOrder = StoredOrder & {
  product: { name: string };
  market: Omit<Market, "code"> & { _id: string };
};

export async function readRecentOrders() {
  const rows = await orders().aggregate<RecentOrder>([
    { $sort: { createdAt: -1 } },
    { $limit: 50 },
    { $lookup: { from: "Offer", localField: "offerId", foreignField: "_id", as: "offer" } },
    { $unwind: "$offer" },
    { $lookup: { from: "Product", localField: "offer.productSlug", foreignField: "_id", as: "product" } },
    { $unwind: "$product" },
    { $lookup: { from: "Market", localField: "offer.marketCode", foreignField: "_id", as: "market" } },
    { $unwind: "$market" },
  ]).toArray();
  return rows.map(({ _id, product, market, quantity, unitPrice, currency, status, createdAt }) => ({
    reference: _id, productName: product.name, market: { ...market, code: market._id },
    quantity, unitPrice, currency, status, createdAt,
  }));
}
