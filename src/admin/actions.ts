"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hasAdminSession } from "@/admin/access";
import { adminCatalog } from "@/admin/catalog-db";
import { usesMongo } from "@/data/mongo";
import { campaignSchema, normalizeSearch, providerKeys } from "@/domain/catalog";

const slug = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);
const marketCode = z.string().trim().regex(/^[a-z]{2}$/);
const short = z.string().trim().min(1).max(120);
const localMedia = z.string().trim().regex(/^\/images\/[a-z0-9_-]+\.(webp|avif|png|jpe?g|mp4|webm)$/i);
const checked = z.preprocess((value) => value === "on", z.boolean());
const fields = z.discriminatedUnion("section", [
  z.object({ section: z.literal("categories"), slug, name: short, image: localMedia.refine((path) => !/\.(mp4|webm)$/i.test(path)) }),
  z.object({ section: z.literal("markets"), code: marketCode, name: short, locale: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/),
    currency: z.string().regex(/^[A-Z]{3}$/), delivery: z.string().trim().min(1).max(1000), active: checked }),
  z.object({ section: z.literal("providers"), key: z.enum(providerKeys), label: short, enabled: checked }),
  z.object({ section: z.literal("products"), slug, name: short, description: z.string().trim().min(1).max(1500), categorySlug: slug,
    features: z.string().max(1200), media: z.string().max(1000), published: checked }),
  z.object({ section: z.literal("offers"), marketCode, productSlug: slug, providerKey: z.enum(providerKeys),
    externalId: short, price: z.coerce.number().int().min(1).max(100000000), active: checked, popular: checked, isNew: checked }),
  z.object({ section: z.literal("campaigns"), offerId: short, slug, published: checked }).extend(campaignSchema.shape),
]);

export type AdminState = { message?: string; success?: boolean };

export async function saveAdminRecord(_state: AdminState, formData: FormData): Promise<AdminState> {
  if (!usesMongo() || !(await hasAdminSession())) return { message: "Accès indisponible." };
  const data = fields.safeParse(Object.fromEntries(formData));
  if (!data.success) return { message: "Vérifiez les champs et leurs formats." };
  const db = adminCatalog();

  try {
    switch (data.data.section) {
      case "categories": {
        const { slug, name, image } = data.data;
        await db.categories.updateOne({ _id: slug }, { $set: { name, image } }, { upsert: true });
        break;
      }
      case "markets": {
        const { code, name, locale, currency, delivery, active } = data.data;
        const values = { name, locale, currency, delivery, active };
        if (!Intl.NumberFormat.supportedLocalesOf(values.locale).length) return { message: "Langue non prise en charge." };
        if (!Intl.supportedValuesOf("currency").includes(values.currency)) return { message: "Code de devise inconnu." };
        await db.markets.updateOne({ _id: code }, { $set: values }, { upsert: true });
        break;
      }
      case "providers": {
        const { key, label, enabled } = data.data;
        await db.providers.updateOne({ _id: key }, { $set: { label, enabled } }, { upsert: true });
        break;
      }
      case "products": {
        const { slug, name, description, categorySlug, published, media, features } = data.data;
        const category = await db.categories.findOne({ _id: categorySlug });
        if (!category) return { message: "La catégorie sélectionnée est introuvable." };
        const validMedia = z.array(localMedia).max(8).safeParse(media.split(/\r?\n/).map((path) => path.trim()).filter(Boolean));
        if (!validMedia.success) return { message: "Utilisez jusqu’à huit fichiers dans /images/." };
        const items = validMedia.data.map((src) => ({
          src, alt: name, kind: /\.(mp4|webm)$/i.test(src) ? "VIDEO" as const : "IMAGE" as const,
        }));
        const product = {
          name, description, categorySlug, published, media: items,
          searchText: normalizeSearch(`${name} ${description}`),
          features: features.split(/\r?\n/).map((feature) => feature.trim()).filter(Boolean),
        };
        await db.products.updateOne({ _id: slug }, { $set: product }, { upsert: true });
        break;
      }
      case "offers": {
        const { marketCode, productSlug, providerKey, externalId, price, active, popular, isNew } = data.data;
        const values = { providerKey, externalId, price, active, popular, isNew };
        const references = await Promise.all([
          db.markets.findOne({ _id: marketCode }),
          db.products.findOne({ _id: productSlug }),
          db.providers.findOne({ _id: providerKey }),
        ]);
        if (references.some((record) => !record)) return { message: "Le pays, le produit ou le partenaire est introuvable." };
        await db.offers.createIndex({ marketCode: 1, productSlug: 1 }, { unique: true, name: "Offer_marketCode_productSlug_key" });
        await db.offers.updateOne(
          { marketCode, productSlug },
          { $set: values, $setOnInsert: { _id: randomUUID(), position: 0 } },
          { upsert: true },
        );
        break;
      }
      case "campaigns": {
        const { offerId, slug, published } = data.data;
        const config = campaignSchema.parse(data.data);
        const offer = await db.offers.findOne({ _id: offerId });
        if (!offer) return { message: "L’offre sélectionnée est introuvable." };
        await db.campaigns.createIndexes([
          { key: { offerId: 1 }, unique: true, name: "LandingPage_offerId_key" },
          { key: { marketCode: 1, slug: 1 }, unique: true, name: "LandingPage_marketCode_slug_key" },
        ]);
        await db.campaigns.updateOne(
          { offerId },
          { $set: { slug, published, config }, $setOnInsert: { _id: randomUUID(), marketCode: offer.marketCode } },
          { upsert: true },
        );
        break;
      }
    }
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return { message: "Un identifiant est déjà utilisé ou une référence est introuvable." };
    }
    return { message: "L’enregistrement a échoué. Réessayez." };
  }
  revalidatePath("/admin");
  revalidatePath("/[country]", "layout");
  return { message: "Modifications enregistrées.", success: true };
}
