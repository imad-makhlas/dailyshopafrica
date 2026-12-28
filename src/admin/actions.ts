"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hasAdminSession } from "@/admin/access";
import { adminCatalog } from "@/admin/catalog-db";
import { usesD1 } from "@/data/d1";
import { saveCatalogMedia } from "@/data/product-photos";
import { campaignSchema, providerKeys } from "@/domain/catalog";
import { isProductVideo } from "@/domain/product-photos";

const slug = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);
const marketCode = z.string().trim().regex(/^[a-z]{2}$/);
const short = z.string().trim().min(1).max(120);
const checked = z.preprocess((value) => value === "on", z.boolean());
const fields = z.discriminatedUnion("section", [
  z.object({ section: z.literal("categories"), slug, name: short, image: z.string().trim().max(120) }),
  z.object({ section: z.literal("markets"), code: marketCode, name: short, locale: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/),
    currency: z.string().regex(/^[A-Z]{3}$/), delivery: z.string().trim().min(1).max(1000), active: checked }),
  z.object({ section: z.literal("providers"), key: z.enum(providerKeys), label: short, enabled: checked }),
  z.object({ section: z.literal("products"), slug, name: short, description: z.string().trim().min(1).max(1500), categorySlug: slug,
    features: z.string().max(1200), media: z.string().max(1000), published: checked }),
  z.object({ section: z.literal("offers"), marketCode, productSlug: slug, providerKey: z.enum(providerKeys),
    externalId: short, price: z.coerce.number().int().min(1).max(100000000), active: checked, popular: checked, isNew: checked }),
  z.object({ section: z.literal("campaigns"), offerId: short, slug, published: checked }).extend(campaignSchema.shape),
]);

export type AdminState = { message?: string; success?: boolean; media?: string[] };

export async function saveAdminRecord(_state: AdminState, formData: FormData): Promise<AdminState> {
  if (!usesD1() || !(await hasAdminSession())) return { message: "Accès indisponible." };
  const data = fields.safeParse(Object.fromEntries(formData));
  if (!data.success) return { message: "Vérifiez les champs et leurs formats." };
  const db = adminCatalog();
  let savedMedia: string[] | undefined;

  try {
    switch (data.data.section) {
      case "categories": {
        const { slug, name, image } = data.data;
        if (!image || /[\r\n]/.test(image) || isProductVideo(image)) {
          return { message: "Choisissez une image pour la catégorie." };
        }
        const result = await saveCatalogMedia(image, formData);
        if ("message" in result) return result;
        await db.saveCategory({ slug, name, image: result.paths[0] });
        savedMedia = result.paths;
        break;
      }
      case "markets": {
        const { code, name, locale, currency, delivery, active } = data.data;
        const values = { name, locale, currency, delivery, active };
        if (!Intl.NumberFormat.supportedLocalesOf(values.locale).length) return { message: "Langue non prise en charge." };
        if (!Intl.supportedValuesOf("currency").includes(values.currency)) return { message: "Code de devise inconnu." };
        await db.saveMarket({ code, ...values });
        break;
      }
      case "providers": {
        const { key, label, enabled } = data.data;
        await db.saveProvider({ key, label, enabled });
        break;
      }
      case "products": {
        const { slug, name, description, categorySlug, published, media, features } = data.data;
        if (!(await db.categoryExists(categorySlug))) return { message: "La catégorie sélectionnée est introuvable." };
        const result = await saveCatalogMedia(media, formData);
        if ("message" in result) return result;
        const items = result.paths.map((src) => ({
          src, alt: name, kind: isProductVideo(src) ? "VIDEO" as const : "IMAGE" as const,
        }));
        await db.saveProduct({
          slug, name, description, categorySlug, published, media: items,
          features: features.split(/\r?\n/).map((feature) => feature.trim()).filter(Boolean),
        });
        savedMedia = result.paths;
        break;
      }
      case "offers": {
        const { marketCode, productSlug, providerKey } = data.data;
        if (!(await db.offerReferencesExist(marketCode, productSlug, providerKey))) {
          return { message: "Le pays, le produit ou le partenaire est introuvable." };
        }
        await db.saveOffer({ ...data.data, id: randomUUID() });
        break;
      }
      case "campaigns": {
        const { offerId, slug, published } = data.data;
        const config = campaignSchema.parse(data.data);
        if (!(await db.saveCampaign(randomUUID(), offerId, slug, config, published))) {
          return { message: "L’offre sélectionnée est introuvable." };
        }
        break;
      }
    }
  } catch (error) {
    if (error instanceof Error && /(?:UNIQUE|FOREIGN KEY) constraint failed/i.test(error.message)) {
      return { message: "Un identifiant est déjà utilisé ou une référence est introuvable." };
    }
    return { message: "L’enregistrement a échoué. Réessayez." };
  }
  revalidatePath("/admin");
  revalidatePath("/[country]", "layout");
  return { message: "Modifications enregistrées.", success: true, media: savedMedia };
}
