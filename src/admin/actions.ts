"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canAccessAdmin } from "@/admin/access";
import { getDb, usesMongo } from "@/data/db";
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
  if (!canAccessAdmin((await headers()).get("authorization")) || !usesMongo()) return { message: "Accès indisponible." };
  const data = fields.safeParse(Object.fromEntries(formData));
  if (!data.success) return { message: "Vérifiez les champs et leurs formats." };
  const db = getDb();

  try {
    switch (data.data.section) {
      case "categories": {
        const { slug, name, image } = data.data;
        await db.category.upsert({ where: { slug }, create: { slug, name, image }, update: { name, image } });
        break;
      }
      case "markets": {
        const { code, name, locale, currency, delivery, active } = data.data;
        const values = { name, locale, currency, delivery, active };
        if (!Intl.NumberFormat.supportedLocalesOf(values.locale).length) return { message: "Langue non prise en charge." };
        if (!Intl.supportedValuesOf("currency").includes(values.currency)) return { message: "Code de devise inconnu." };
        await db.market.upsert({ where: { code }, create: { code, ...values }, update: values });
        break;
      }
      case "providers": {
        const { key, label, enabled } = data.data;
        await db.affiliateProvider.upsert({ where: { key }, create: { key, label, enabled }, update: { label, enabled } });
        break;
      }
      case "products": {
        const { slug, name, description, categorySlug, published, media, features } = data.data;
        const category = await db.category.findUnique({ where: { slug: categorySlug } });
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
        await db.product.upsert({ where: { slug }, create: { slug, ...product }, update: product });
        break;
      }
      case "offers": {
        const { marketCode, productSlug, providerKey, externalId, price, active, popular, isNew } = data.data;
        const values = { providerKey, externalId, price, active, popular, isNew };
        const references = await Promise.all([
          db.market.findUnique({ where: { code: marketCode } }),
          db.product.findUnique({ where: { slug: productSlug } }),
          db.affiliateProvider.findUnique({ where: { key: providerKey } }),
        ]);
        if (references.some((record) => !record)) return { message: "Le pays, le produit ou le partenaire est introuvable." };
        await db.offer.upsert({
          where: { marketCode_productSlug: { marketCode, productSlug } },
          create: { marketCode, productSlug, ...values }, update: values,
        });
        break;
      }
      case "campaigns": {
        const { offerId, slug, published } = data.data;
        const config = campaignSchema.parse(data.data);
        const offer = await db.offer.findUnique({ where: { id: offerId } });
        if (!offer) return { message: "L’offre sélectionnée est introuvable." };
        await db.landingPage.upsert({
          where: { offerId }, create: { offerId, marketCode: offer.marketCode, slug, published, config },
          update: { slug, published, config },
        });
        break;
      }
    }
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && (error.code === "P2002" || error.code === "P2003")) {
      return { message: "Un identifiant est déjà utilisé ou une référence est introuvable." };
    }
    return { message: "L’enregistrement a échoué. Réessayez." };
  }
  revalidatePath("/admin");
  revalidatePath("/[country]", "layout");
  return { message: "Modifications enregistrées.", success: true };
}
