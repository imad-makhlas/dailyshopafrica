import { MongoClient, type Db, type Document } from "mongodb";
import { demoCampaigns, demoCategories, demoListings } from "../src/data/demo";
import { normalizeSearch, providerKeys } from "../src/domain/catalog";
import { demoMarket, upcomingMarkets } from "../src/domain/markets";

async function createIndexes(db: Db) {
  await db.collection("Product").createIndex({ categorySlug: 1 }, { name: "Product_categorySlug_idx" });
  await db.collection("Offer").createIndexes([
    { key: { marketCode: 1, productSlug: 1 }, unique: true, name: "Offer_marketCode_productSlug_key" },
    { key: { marketCode: 1, active: 1, popular: 1, position: 1 }, name: "Offer_marketCode_active_popular_position_idx" },
    { key: { marketCode: 1, active: 1, isNew: 1, position: 1 }, name: "Offer_marketCode_active_isNew_position_idx" },
    { key: { marketCode: 1, active: 1, price: 1 }, name: "Offer_marketCode_active_price_idx" },
  ]);
  await db.collection("LandingPage").createIndexes([
    { key: { offerId: 1 }, unique: true, name: "LandingPage_offerId_key" },
    { key: { marketCode: 1, slug: 1 }, unique: true, name: "LandingPage_marketCode_slug_key" },
  ]);
  await db.collection("Order").createIndex({ offerId: 1, createdAt: 1 }, { name: "Order_offerId_createdAt_idx" });
}

async function seedDemo(db: Db) {
  const collection = (name: string) => db.collection<Document & { _id: string }>(name);
  const addIfMissing = async (name: string, id: string, fields: Document) => {
    await collection(name).updateOne({ _id: id }, { $setOnInsert: fields }, { upsert: true });
  };
  const { code, ...market } = demoMarket;
  await addIfMissing("Market", code, { ...market, active: true });
  for (const { code: futureCode, name } of upcomingMarkets) {
    await addIfMissing("Market", futureCode, { ...market, name, locale: `fr-${futureCode.toUpperCase()}`, active: false });
  }
  for (const key of providerKeys) await addIfMissing("AffiliateProvider", key, { label: key, enabled: true });
  for (const { slug, ...category } of demoCategories) await addIfMissing("Category", slug, category);

  for (const [position, { product, offer, price, popular, isNew, campaignSlug }] of demoListings.entries()) {
    const { slug, ...fields } = product;
    await addIfMissing("Product", slug, { ...fields, published: true, searchText: normalizeSearch(`${product.name} ${product.description}`) });
    const saved = await collection("Offer").findOneAndUpdate(
      { marketCode: code, productSlug: slug },
      { $setOnInsert: { _id: offer.id, providerKey: offer.provider, externalId: offer.externalId, price, active: true, popular, isNew, position } },
      { upsert: true, returnDocument: "after" },
    );
    if (campaignSlug && saved) {
      await collection("LandingPage").updateOne({ offerId: saved._id }, {
        $setOnInsert: { _id: offer.id, marketCode: code, slug: campaignSlug, config: demoCampaigns[campaignSlug], published: true },
      }, { upsert: true });
    }
  }
}

async function main() {
  const mode = process.argv[2];
  if (mode !== "init" && mode !== "seed") throw new Error("Use init or seed.");
  const uri = process.env.DATABASE_URL;
  if (!uri || !new URL(uri).pathname.slice(1)) throw new Error("Set DATABASE_URL with an explicit database name.");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const db = client.db();
    await createIndexes(db);
    if (mode === "seed") await seedDemo(db);
    console.log(mode === "seed" ? "Données de démonstration prêtes." : "Index MongoDB prêts.");
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  const name = error instanceof Error ? error.name : "Erreur";
  console.error(`Échec de la préparation de MongoDB (${name}). Vérifiez DATABASE_URL et l’accès Atlas.`);
  process.exitCode = 1;
});
