import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { MongoClient, type Document } from "mongodb";
import { demoCampaigns, demoCategories, demoListings } from "../src/data/demo";
import { normalizeSearch, providerKeys } from "../src/domain/catalog";
import { demoMarket, upcomingMarkets } from "../src/domain/markets";

type Value = string | number | boolean | null;
type Row = Record<string, Value>;

function literal(value: Value) {
  if (value === null) return "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "number" && Number.isSafeInteger(value)) return String(value);
  if (typeof value === "string" && !value.includes("\0")) return "'" + value.replaceAll("'", "''") + "'";
  throw new Error("Valeur incompatible avec l’import D1.");
}

function insert(table: string, primaryKey: string, row: Row) {
  return `INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.values(row).map(literal).join(", ")}) ON CONFLICT(${primaryKey}) DO NOTHING;`;
}

function demoStatements() {
  const { code, ...market } = demoMarket;
  const statements = [
    insert("markets", "code", { code, ...market, active: true }),
    ...upcomingMarkets.map(({ code, name }) => insert("markets", "code", {
      ...market, code, name, locale: `fr-${code.toUpperCase()}`, active: false,
    })),
    ...providerKeys.map((key) => insert("providers", "key", { key, label: key, enabled: true })),
    ...demoCategories.map((category) => insert("categories", "slug", { ...category, searchName: normalizeSearch(category.name) })),
  ];
  for (const [position, { product, offer, price, popular, isNew, campaignSlug }] of demoListings.entries()) {
    const { slug, name, description, categorySlug, features, media } = product;
    statements.push(
      insert("products", "slug", { slug, name, description, categorySlug, published: true,
        features: JSON.stringify(features), media: JSON.stringify(media), searchText: normalizeSearch(`${name} ${description}`) }),
      insert("offers", "id", { id: offer.id, marketCode: code, productSlug: slug, providerKey: offer.provider,
        externalId: offer.externalId, price, active: true, popular, isNew, position }),
    );
    if (campaignSlug) statements.push(insert("campaigns", "id", {
      id: offer.id, offerId: offer.id, marketCode: code, slug: campaignSlug,
      config: JSON.stringify(demoCampaigns[campaignSlug]), published: true,
    }));
  }
  return statements;
}

// Export catalogue fields and real order records from the legacy database.
async function atlasStatements() {
  const uri = process.env.ATLAS_MIGRATION_URL || process.env.DATABASE_URL;
  if (!uri || !new URL(uri).pathname.slice(1)) throw new Error("Renseignez ATLAS_MIGRATION_URL avec le nom de la base Atlas.");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  const mappings: [string, string, string, (doc: Document) => Row][] = [
    ["Market", "markets", "code", (doc) => ({
      code: doc._id, name: doc.name, locale: doc.locale, currency: doc.currency, delivery: doc.delivery, active: doc.active,
    })],
    ["Category", "categories", "slug", (doc) => ({
      slug: doc._id, name: doc.name, image: doc.image, searchName: normalizeSearch(doc.name),
    })],
    ["AffiliateProvider", "providers", "key", (doc) => ({ key: doc._id, label: doc.label, enabled: doc.enabled })],
    ["Product", "products", "slug", (doc) => ({
      slug: doc._id, name: doc.name, description: doc.description, categorySlug: doc.categorySlug,
      features: JSON.stringify(doc.features ?? []), media: JSON.stringify(doc.media ?? []),
      published: doc.published, searchText: normalizeSearch(`${doc.name} ${doc.description}`),
    })],
    ["Offer", "offers", "id", (doc) => ({
      id: doc._id, marketCode: doc.marketCode, productSlug: doc.productSlug, providerKey: doc.providerKey,
      externalId: doc.externalId, price: doc.price, active: doc.active, popular: doc.popular, isNew: doc.isNew,
      position: doc.position ?? 0,
    })],
    ["LandingPage", "campaigns", "id", (doc) => ({
      id: doc._id, offerId: doc.offerId, marketCode: doc.marketCode, slug: doc.slug,
      config: JSON.stringify(doc.config), published: doc.published,
    })],
    ["Order", "orders", "reference", (doc) => ({
      reference: doc._id, offerId: doc.offerId, status: doc.status, unitPrice: doc.unitPrice,
      currency: doc.currency, quantity: doc.quantity,
      attribution: doc.attribution ? JSON.stringify(doc.attribution) : null,
      createdAt: new Date(doc.createdAt).toISOString(),
    })],
  ];
  try {
    const statements: string[] = [];
    for (const [collection, table, primaryKey, map] of mappings) {
      const filter = table === "orders" ? { status: { $ne: "MOCK_ACCEPTED" } } : {};
      for await (const doc of client.db().collection(collection).find(filter).sort({ _id: 1 })) {
        statements.push(insert(table, primaryKey, map(doc)));
      }
    }
    if (!statements.length) throw new Error("La base Atlas sélectionnée est vide.");
    return statements;
  } finally {
    await client.close();
  }
}

async function main() {
  const mode = process.argv[2];
  if (mode !== "demo" && mode !== "atlas") throw new Error("Choisissez demo ou atlas.");
  const output = resolve(process.argv[3] ?? `.wrangler/d1-${mode}.sql`);
  const statements = mode === "demo" ? demoStatements() : await atlasStatements();
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, statements.join("\n") + "\n", "utf8");
  console.log(`${statements.length} lignes exportées dans ${output}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error && error.name.startsWith("Mongo")
    ? "Export Atlas impossible. Vérifiez l’URI, les identifiants et l’accès réseau."
    : error instanceof TypeError ? "Configuration Atlas invalide." : error instanceof Error ? error.message : "Export impossible.");
  process.exitCode = 1;
});
