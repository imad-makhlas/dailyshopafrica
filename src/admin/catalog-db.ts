import "server-only";
import { getMongoDb } from "@/data/mongo";
import type { Category, Product, ProviderKey } from "@/domain/catalog";
import type { Market } from "@/domain/markets";

type Stored<T, Key extends keyof T> = Omit<T, Key> & { _id: T[Key] };
type Offer = {
  _id: string;
  marketCode: string;
  productSlug: string;
  providerKey: ProviderKey;
  externalId: string;
  price: number;
  active: boolean;
  popular: boolean;
  isNew: boolean;
  position: number;
};
type Campaign = { _id: string; offerId: string; marketCode: string; slug: string; config: unknown; published: boolean };

export function adminCatalog() {
  const db = getMongoDb();
  return {
    categories: db.collection<Stored<Category, "slug">>("Category"),
    markets: db.collection<Stored<Market & { active: boolean }, "code">>("Market"),
    providers: db.collection<{ _id: ProviderKey; label: string; enabled: boolean }>("AffiliateProvider"),
    products: db.collection<Stored<Product & { published: boolean; searchText: string }, "slug">>("Product"),
    offers: db.collection<Offer>("Offer"),
    campaigns: db.collection<Campaign>("LandingPage"),
  };
}
