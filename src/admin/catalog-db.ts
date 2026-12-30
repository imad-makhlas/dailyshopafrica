import "server-only";
import type { MarketPreset } from "@/admin/market-presets";
import { getD1 } from "@/data/d1";
import { normalizeSearch, providerDisplayName, type Campaign, type Category, type Product, type ProviderKey } from "@/domain/catalog";
import type { Market } from "@/domain/markets";

type AdminProduct = Product & { published: boolean };
type AdminMarket = Market & { active: boolean };
type AdminProvider = { key: ProviderKey; label: string; enabled: boolean };
type AdminOffer = {
  id: string; marketCode: string; productSlug: string; providerKey: ProviderKey; externalId: string;
  price: number; previousPrice: number | null; active: boolean; popular: boolean; isNew: boolean; manualFulfillment: boolean;
  adcomboApi: boolean; adcomboVariantId: string | null;
};
type AdminCampaign = { id: string; offerId: string; marketCode: string; slug: string; config: unknown; published: boolean };

export function adminCatalog() {
  const db = getD1();
  return {
    async listCategories() {
      return (await db.prepare("SELECT slug, name, image FROM categories ORDER BY name").all<Category>()).results;
    },
    async listMarkets() {
      const { results } = await db.prepare(
        "SELECT code, name, locale, currency, delivery, active FROM markets ORDER BY name",
      ).all<Omit<AdminMarket, "active"> & { active: number }>();
      return results.map((row) => ({ ...row, active: Boolean(row.active) }));
    },
    async listProviders() {
      const { results } = await db.prepare("SELECT key, label, enabled FROM providers ORDER BY key")
        .all<Omit<AdminProvider, "enabled"> & { enabled: number }>();
      return results.map((row) => ({ ...row, label: providerDisplayName(row.key, row.label), enabled: Boolean(row.enabled) }));
    },
    async listProducts() {
      const { results } = await db.prepare(
        "SELECT slug, name, description, categorySlug, features, media, published FROM products ORDER BY name",
      ).all<Omit<AdminProduct, "features" | "media" | "published"> & { features: string; media: string; published: number }>();
      return results.map((row) => ({
        ...row, features: JSON.parse(row.features) as Product["features"],
        media: JSON.parse(row.media) as Product["media"], published: Boolean(row.published),
      }));
    },
    async listProductNames() {
      return (await db.prepare("SELECT slug, name FROM products ORDER BY name").all<Pick<Product, "slug" | "name">>()).results;
    },
    async listOffers() {
      const { results } = await db.prepare(`
        SELECT * FROM offers ORDER BY marketCode, productSlug
      `).all<Omit<AdminOffer, "active" | "popular" | "isNew" | "manualFulfillment" | "adcomboApi"> & {
        active: number; popular: number; isNew: number; manualFulfillment: number; adcomboApi: number;
      }>();
      return results.map((row) => ({
        ...row, previousPrice: row.previousPrice ?? null, active: Boolean(row.active), popular: Boolean(row.popular), isNew: Boolean(row.isNew),
        manualFulfillment: Boolean(row.manualFulfillment), adcomboApi: Boolean(row.adcomboApi),
      }));
    },
    async listCampaigns() {
      const { results } = await db.prepare("SELECT id, offerId, marketCode, slug, config, published FROM campaigns ORDER BY slug")
        .all<Omit<AdminCampaign, "config" | "published"> & { config: string; published: number }>();
      return results.map((row) => ({ ...row, config: JSON.parse(row.config) as unknown, published: Boolean(row.published) }));
    },
    async categoryExists(slug: string) {
      return Boolean(await db.prepare("SELECT 1 FROM categories WHERE slug = ?").bind(slug).first());
    },
    async offerReferencesExist(market: string, product: string, provider: ProviderKey, canCreateMarket: boolean) {
      return Boolean(await db.prepare(`
        SELECT 1 WHERE (? OR EXISTS (SELECT 1 FROM markets WHERE code = ?))
          AND EXISTS (SELECT 1 FROM products WHERE slug = ?)
          AND EXISTS (SELECT 1 FROM providers WHERE key = ?)
      `).bind(Number(canCreateMarket), market, product, provider).first());
    },
    async saveCategory({ slug, name, image }: Category) {
      await db.prepare(`
        INSERT INTO categories (slug, name, image, searchName) VALUES (?, ?, ?, ?)
        ON CONFLICT(slug) DO UPDATE SET name = excluded.name, image = excluded.image, searchName = excluded.searchName
      `).bind(slug, name, image, normalizeSearch(name)).run();
    },
    async saveMarket({ code, name, locale, currency, delivery, active }: AdminMarket, editing: boolean) {
      const statement = editing
        ? "UPDATE markets SET name = ?, locale = ?, currency = ?, delivery = ?, active = ? WHERE code = ?"
        : "INSERT INTO markets (name, locale, currency, delivery, active, code) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(code) DO NOTHING";
      const result = await db.prepare(statement).bind(name, locale, currency, delivery, Number(active), code).run();
      return result.meta.changes > 0;
    },
    async saveProvider({ key, label, enabled }: AdminProvider) {
      await db.prepare(`
        INSERT INTO providers (key, label, enabled) VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET label = excluded.label, enabled = excluded.enabled
      `).bind(key, providerDisplayName(key, label), Number(enabled)).run();
    },
    async saveProduct({ slug, name, description, categorySlug, media, features, published }: AdminProduct, editing: boolean) {
      const statement = editing ? `
        UPDATE products SET name = ?, description = ?, categorySlug = ?, media = ?, features = ?, published = ?, searchText = ?
        WHERE slug = ?
      ` : `
        INSERT INTO products (name, description, categorySlug, media, features, published, searchText, slug)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(slug) DO UPDATE SET name = excluded.name, description = excluded.description,
          categorySlug = excluded.categorySlug, media = excluded.media, features = excluded.features,
          published = excluded.published, searchText = excluded.searchText
      `;
      const result = await db.prepare(statement).bind(name, description, categorySlug, JSON.stringify(media), JSON.stringify(features),
        Number(published), normalizeSearch(`${name} ${description}`), slug).run();
      return result.meta.changes > 0;
    },
    async deleteProduct(slug: string) {
      const deletableProduct = `
        SELECT p.slug FROM products p WHERE p.slug = ? AND NOT EXISTS (
          SELECT 1 FROM orders o JOIN offers f ON f.id = o.offerId
          WHERE f.productSlug = p.slug AND o.status <> 'MOCK_ACCEPTED'
        )
      `;
      const deletableOffers = `SELECT id FROM offers WHERE productSlug IN (${deletableProduct})`;
      const [, , , , remaining] = await db.batch([
        db.prepare(`DELETE FROM campaigns WHERE offerId IN (${deletableOffers})`).bind(slug),
        db.prepare(`DELETE FROM orders WHERE status = 'MOCK_ACCEPTED' AND offerId IN (${deletableOffers})`).bind(slug),
        db.prepare(`DELETE FROM offers WHERE productSlug IN (${deletableProduct})`).bind(slug),
        db.prepare(`DELETE FROM products WHERE slug IN (${deletableProduct})`).bind(slug),
        db.prepare("SELECT slug FROM products WHERE slug = ?").bind(slug),
      ]);
      return remaining.results.length === 0;
    },
    async saveOffer({ id, marketCode, productSlug, providerKey, externalId, price, previousPrice, active, popular, isNew,
      manualFulfillment, adcomboApi, adcomboVariantId }: AdminOffer, market?: MarketPreset) {
      const { results: columns } = await db.prepare("PRAGMA table_info(offers)").all<{ name: string }>();
      const hasPreviousPrice = columns.some(({ name }) => name === "previousPrice");
      if (!hasPreviousPrice && previousPrice !== null) return false;
      const offer = db.prepare(`
        INSERT INTO offers (id, marketCode, productSlug, providerKey, externalId, price, ${hasPreviousPrice ? "previousPrice," : ""} active, popular, isNew,
          manualFulfillment, adcomboApi, adcomboVariantId)
        VALUES (?, ?, ?, ?, ?, ?, ${hasPreviousPrice ? "?," : ""} ?, ?, ?, ?, ?, ?)
        ON CONFLICT(marketCode, productSlug) DO UPDATE SET providerKey = excluded.providerKey,
          externalId = excluded.externalId, price = excluded.price, active = excluded.active,
          ${hasPreviousPrice ? "previousPrice = excluded.previousPrice," : ""}
          popular = excluded.popular, isNew = excluded.isNew, manualFulfillment = excluded.manualFulfillment,
          adcomboApi = excluded.adcomboApi, adcomboVariantId = excluded.adcomboVariantId
      `).bind(id, marketCode, productSlug, providerKey, externalId, price, ...(hasPreviousPrice ? [previousPrice] : []), Number(active), Number(popular), Number(isNew),
        Number(manualFulfillment), Number(adcomboApi), adcomboVariantId);
      if (!market) {
        await offer.run();
        return true;
      }

      await db.batch([
        db.prepare(`
          INSERT INTO markets (code, name, locale, currency, delivery, active)
          VALUES (?, ?, ?, ?, '', 0) ON CONFLICT(code) DO NOTHING
        `).bind(market.code, market.name, market.locale, market.currency),
        offer,
      ]);
      return true;
    },
    async saveCampaign(id: string, offerId: string, slug: string, config: Campaign, published: boolean, editing: boolean) {
      const result = editing
        ? await db.prepare(`
          UPDATE campaigns SET slug = ?, config = ?, published = ? WHERE id = ? AND offerId = ?
        `).bind(slug, JSON.stringify(config), Number(published), id, offerId).run()
        : await db.prepare(`
        INSERT INTO campaigns (id, offerId, marketCode, slug, config, published)
        SELECT ?, id, marketCode, ?, ?, ? FROM offers WHERE id = ?
        ON CONFLICT(marketCode, slug) DO NOTHING
      `).bind(id, slug, JSON.stringify(config), Number(published), offerId).run();
      return result.meta.changes > 0;
    },
  };
}
