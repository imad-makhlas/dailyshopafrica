"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hasAdminSession } from "@/admin/access";
import { adminCatalog } from "@/admin/catalog-db";
import { getMarketPreset } from "@/admin/market-presets";
import { usesD1 } from "@/data/d1";
import { saveCatalogMedia } from "@/data/product-photos";
import { campaignSchema, colorSchema, isCampaignVideo, providerKeys, type Media } from "@/domain/catalog";
import { readCampaignPreviewFields } from "@/domain/campaign-preview";
import { isProductVideo } from "@/domain/product-photos";
import { parseAdcomboOfferId } from "@/domain/order";
import { themeKeys } from "@/domain/product-theme";

const slug = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);
const marketCode = z.string().trim().regex(/^[a-z]{2}$/);
const short = z.string().trim().min(1).max(120);
const checked = z.preprocess((value) => value === "on", z.boolean());
const optionalColor = z.preprocess((value) => value === "" ? undefined : value, colorSchema.optional());
const offerPrice = z.coerce.number().int().min(1).max(100000000);
const lines = (value: string) => value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
const fields = z.discriminatedUnion("section", [
  z.object({ section: z.literal("categories"), slug, name: short, image: z.string().trim().max(120) }),
  z.object({ section: z.literal("markets"), recordId: marketCode.optional(), code: marketCode, name: short,
    locale: z.string().regex(/^[a-z]{2,3}-[A-Z]{2}$/),
    currency: z.string().regex(/^[A-Z]{3}$/), delivery: z.string().trim().max(1000), active: checked }),
  z.object({ section: z.literal("providers"), key: z.enum(providerKeys), label: short, enabled: checked }),
  z.object({ section: z.literal("products"), slug, recordId: slug.optional(), name: short, description: z.string().trim().min(1).max(1500), categorySlug: slug,
    features: z.string().max(1200), media: z.string().max(1000), published: checked,
    photoColor: optionalColor, themeColor: optionalColor }),
  z.object({ section: z.literal("offers"), marketCode, productSlug: slug, providerKey: z.enum(providerKeys),
    externalId: z.string().trim().max(120), price: offerPrice,
    previousPrice: z.preprocess((value) => value === "" ? undefined : value, offerPrice.optional()),
    active: checked, popular: checked, isNew: checked,
    manualFulfillment: checked, adcomboApi: checked, adcomboVariantId: z.string().trim().max(100).optional() }),
  z.object({
    section: z.literal("campaigns"), recordId: short.optional(), offerId: short, slug, published: checked,
    campaignMedia: z.string().max(1000), video: z.string().trim().max(600).refine((value) => !value || isCampaignVideo(value)),
    photoColor: optionalColor,
    details: z.string().trim().max(1500), benefits: z.string().max(1812),
    mobileOrder: z.enum(["DETAILS", "ORDER"]), motion: checked,
    layout: z.enum(["EDITORIAL", "FEATURE", "PREVIEW_V2"]),
  }).extend(campaignSchema.pick({ title: true, subtitle: true, intro: true, actionLabel: true, font: true }).shape),
]);

export type AdminState = { message?: string; success?: boolean; media?: string[]; photoColor?: string };

export async function deleteAdminProduct(_state: AdminState, formData: FormData): Promise<AdminState> {
  if (!usesD1() || !(await hasAdminSession())) return { message: "Accès indisponible." };
  const product = slug.safeParse(formData.get("slug"));
  if (!product.success) return { message: "Identifiant produit invalide." };

  try {
    if (!(await adminCatalog().deleteProduct(product.data))) {
      return { message: "Ce produit est lié à des commandes. Décochez « Publié » pour le retirer de la boutique et conserver son historique." };
    }
  } catch {
    return { message: "La suppression a échoué. Réessayez." };
  }
  revalidatePath("/", "layout");
  redirect("/admin?section=products&deleted=1");
}

export async function saveAdminRecord(_state: AdminState, formData: FormData): Promise<AdminState> {
  if (!usesD1() || !(await hasAdminSession())) return { message: "Accès indisponible." };
  const data = fields.safeParse(Object.fromEntries(formData));
  if (!data.success) return { message: "Vérifiez les champs et leurs formats." };
  const db = adminCatalog();
  let savedMedia: string[] | undefined;
  let photoColor: string | undefined;
  let createdPreview: string | undefined;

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
        const market = data.data;
        const { recordId } = market;
        if (recordId ? recordId !== market.code : !getMarketPreset(market.code)) return { message: "Choisissez un code pays valide." };
        if (!Intl.NumberFormat.supportedLocalesOf(market.locale).length) return { message: "Langue non prise en charge." };
        if (!Intl.supportedValuesOf("currency").includes(market.currency)) return { message: "Code de devise inconnu." };
        if (market.active && !market.delivery) return { message: "Renseignez les conditions de livraison avant d’activer ce pays." };
        if (!(await db.saveMarket(market, Boolean(recordId)))) {
          return { message: recordId ? "Ce pays est introuvable." : "Ce pays est déjà configuré. Ouvrez sa fiche pour le modifier." };
        }
        break;
      }
      case "providers": {
        const { key, label, enabled } = data.data;
        await db.saveProvider({ key, label, enabled });
        break;
      }
      case "products": {
        const { slug, recordId, name, description, categorySlug, published, media, features, photoColor: analyzedColor, themeColor } = data.data;
        if (recordId && recordId !== slug) return { message: "L’identifiant d’un produit existant est fixe." };
        if (!(await db.categoryExists(categorySlug))) return { message: "La catégorie sélectionnée est introuvable." };
        const result = await saveCatalogMedia(media, formData);
        if ("message" in result) return result;
        const primary = result.paths.find((src) => !isProductVideo(src));
        const items: Media[] = result.paths.map((src) => ({
          src, alt: name, kind: isProductVideo(src) ? "VIDEO" : "IMAGE",
          ...(src === primary ? { photoColor: analyzedColor, themeColor } : {}),
        }));
        const saved = await db.saveProduct({
          slug, name, description, categorySlug, published, media: items,
          features: lines(features),
        }, Boolean(recordId));
        if (!saved) return { message: "Ce produit a été supprimé. Revenez à la liste des produits." };
        savedMedia = result.paths;
        photoColor = primary ? analyzedColor : undefined;
        break;
      }
      case "offers": {
        const { marketCode, productSlug, providerKey, price, previousPrice, manualFulfillment, adcomboApi, adcomboVariantId } = data.data;
        if (previousPrice !== undefined && previousPrice <= price) {
          return { message: "L’ancien prix doit être supérieur au prix actuel." };
        }
        if (manualFulfillment && providerKey !== "CODINAFRICA") {
          return { message: "La saisie manuelle est disponible pour les offres CODinAfrica." };
        }
        if (!manualFulfillment && !data.data.externalId) return { message: "Renseignez l’identifiant externe de l’offre." };
        if (adcomboApi && (providerKey !== "ADCOMBO" || !parseAdcomboOfferId(data.data.externalId))) {
          return { message: "Pour activer l’API, sélectionnez AdCombo et indiquez l’identifiant numérique de l’offre." };
        }
        const preset = getMarketPreset(marketCode);
        const newMarket = preset?.currency ? preset : undefined;
        if (!(await db.offerReferencesExist(marketCode, productSlug, providerKey, Boolean(newMarket)))) {
          return { message: "Le pays, le produit ou le partenaire est introuvable." };
        }
        const saved = await db.saveOffer({ ...data.data, previousPrice: previousPrice ?? null, adcomboVariantId: providerKey === "ADCOMBO" ? adcomboVariantId || null : null,
          id: randomUUID() }, newMarket);
        if (!saved) return { message: "La mise à jour D1 est nécessaire pour enregistrer un ancien prix." };
        break;
      }
      case "campaigns": {
        const { recordId, offerId, slug, published, campaignMedia, video, title, details, benefits, photoColor: analyzedColor } = data.data;
        const theme = Object.fromEntries(themeKeys.flatMap((key) => {
          const value = formData.get(`theme-${key}`);
          return typeof value === "string" && value.trim() ? [[key, value.trim()]] : [];
        }));
        const isPreview = data.data.layout === "PREVIEW_V2";
        const preview = isPreview ? readCampaignPreviewFields(formData) : undefined;
        if (preview && !preview.success) {
          return { message: "Vérifiez les packs, les frais de livraison et les champs de la V2. Chaque ligne doit suivre le format indiqué." };
        }
        const parsed = campaignSchema.safeParse({
          ...data.data, layout: isPreview ? "EDITORIAL" : data.data.layout,
          preview: preview?.data && { ...preview.data, published },
          theme, details: details || undefined, benefits: lines(benefits),
        });
        if (!parsed.success) return { message: "Vérifiez les couleurs hexadécimales et les détails de la campagne." };
        const result = await saveCatalogMedia(campaignMedia, formData);
        if ("message" in result) return result;
        const primary = result.paths.find((src) => !isProductVideo(src));
        const media: Media[] = result.paths.map((src) => ({
          src, alt: title, kind: isProductVideo(src) ? "VIDEO" : "IMAGE",
          ...(src === primary ? { photoColor: analyzedColor } : {}),
        }));
        if (video) media.push({ src: video, alt: title, kind: "VIDEO" });
        const config = { ...parsed.data, media };
        const campaignId = recordId ?? randomUUID();
        if (!(await db.saveCampaign(campaignId, offerId, slug, config, published, Boolean(recordId)))) {
          return { message: "L’offre est introuvable ou ce slug est déjà utilisé dans ce pays." };
        }
        savedMedia = result.paths;
        photoColor = primary ? analyzedColor : undefined;
        if (isPreview && !recordId) createdPreview = campaignId;
        break;
      }
    }
  } catch (error) {
    if (error instanceof Error && /UNIQUE constraint failed: campaigns\.offerId/i.test(error.message)) {
      return { message: "Appliquez la migration D1 des campagnes multiples pour ajouter une deuxième page à cette offre." };
    }
    if (error instanceof Error && /(?:UNIQUE|FOREIGN KEY) constraint failed/i.test(error.message)) {
      return { message: "Un identifiant est déjà utilisé ou une référence est introuvable." };
    }
    return { message: "L’enregistrement a échoué. Réessayez." };
  }
  revalidatePath("/admin");
  if (data.data.section === "categories") {
    revalidatePath("/");
    revalidatePath("/products");
  }
  revalidatePath("/[country]", "layout");
  revalidatePath("/[country]/products/[slug]", "page");
  revalidatePath("/[country]/landing/[slug]", "page");
  if (createdPreview) redirect(`/admin?section=campaigns&id=${encodeURIComponent(createdPreview)}`);
  if (data.data.section === "markets" && !data.data.recordId) redirect(`/admin?section=markets&id=${data.data.code}`);
  return { message: "Modifications enregistrées.", success: true, media: savedMedia, photoColor };
}
