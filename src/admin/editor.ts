import "server-only";
import type { AdminField } from "@/admin/form";
import { campaignSchema, providerKeys, providerNames } from "@/domain/catalog";
import { themeKeys } from "@/domain/product-theme";
import { adminCatalog } from "@/admin/catalog-db";
import { listMarketPresets, type MarketPreset } from "@/admin/market-presets";
import { readListing } from "@/data/d1-catalog";
import { adcomboCheckoutBlockers } from "@/integrations/checkout-mode";

export const adminSections = {
  products: "Produits", categories: "Catégories", markets: "Pays", offers: "Offres & tarifs",
  providers: "Partenaires", campaigns: "Pages de campagne", orders: "Commandes",
} as const;

export type AdminSection = Exclude<keyof typeof adminSections, "orders">;
type RecordLink = { value: string; label: string };
type Editor = {
  records: RecordLink[];
  fields: AdminField[];
  countryOptions?: MarketPreset[];
  previewHref?: string;
  publicHref?: string;
  adcomboBlockers?: string[];
  missingDependency?: { title: string; message: string; section: AdminSection; action: string };
};
const option = (value: string, label: string = value) => ({ value, label });
const themeLabels = {
  primary: "Couleur principale", secondary: "Couleur secondaire", accent: "Accent", background: "Fond",
  surface: "Surface du formulaire", foreground: "Texte", button: "Bouton", border: "Bordures",
  gradientStart: "Dégradé · début", gradientEnd: "Dégradé · fin", hover: "Survol du bouton",
};

export async function getEditor(section: AdminSection, id: string): Promise<Editor> {
  const db = adminCatalog();
  switch (section) {
    case "products": {
      const [records, categories] = await Promise.all([
        db.listProducts(),
        db.listCategories(),
      ]);
      const row = records.find(({ slug }) => slug === id);
      const primary = row?.media.find(({ kind }) => kind === "IMAGE");
      return {
        records: records.map(({ slug, name }) => option(slug, name)),
        missingDependency: categories.length ? undefined : {
          title: "Créez votre première catégorie", message: "Chaque produit doit être rattaché à une catégorie.",
          section: "categories", action: "Créer une catégorie",
        },
        fields: [
          { name: "slug", label: "Slug", value: row?.slug, locked: Boolean(row) },
          { name: "name", label: "Nom", value: row?.name },
          { name: "categorySlug", label: "Catégorie", value: row?.categorySlug, options: categories.map(({ slug, name }) => option(slug, name)) },
          { name: "description", label: "Description", type: "textarea", value: row?.description },
          { name: "features", label: "Caractéristiques (une par ligne)", type: "textarea", value: row?.features.join("\n"), placeholder: "Titre | Précision facultative", optional: true },
          { name: "media", label: "Photos du produit", type: "media", value: row?.media.map(({ src }) => src).join("\n"), photoColor: primary?.photoColor, optional: true },
          { name: "themeColor", label: "Teinte de la fiche et des campagnes (facultatif)", value: primary?.themeColor, placeholder: "Automatique ou #17382B", optional: true },
          { name: "published", label: "Publié", type: "checkbox", value: row?.published },
        ],
      };
    }
    case "categories": {
      const records = await db.listCategories();
      const row = records.find(({ slug }) => slug === id);
      return { records: records.map(({ slug, name }) => option(slug, name)), fields: [
        { name: "slug", label: "Slug", value: row?.slug, locked: Boolean(row) },
        { name: "name", label: "Nom", value: row?.name },
        { name: "image", label: "Image de la catégorie", type: "media", value: row?.image, singlePhoto: true },
      ] };
    }
    case "markets": {
      const records = await db.listMarkets();
      const row = records.find(({ code }) => code === id);
      const configured = new Set(records.map(({ code }) => code));
      return {
        records: records.map(({ code, name }) => option(code, name)),
        countryOptions: row ? undefined : listMarketPresets().filter(({ code }) => !configured.has(code)),
        fields: [
          { name: "code", label: "Code pays", value: row?.code, locked: Boolean(row) },
          { name: "name", label: "Nom", value: row?.name },
          { name: "locale", label: "Paramètre régional (ex. fr-CI)", value: row?.locale },
          { name: "currency", label: "Devise ISO (ex. XOF)", value: row?.currency },
          { name: "delivery", label: "Conditions de livraison", type: "textarea", value: row?.delivery,
            optional: true, placeholder: "À renseigner pour activer le pays" },
          { name: "active", label: "Pays actif", type: "checkbox", value: row?.active },
        ],
      };
    }
    case "providers": {
      const records = await db.listProviders();
      const row = records.find(({ key }) => key === id);
      return { records: records.map(({ key, label }) => option(key, label)), fields: [
        { name: "key", label: "Intégration partenaire", value: row?.key, options: (row ? [row.key] : providerKeys).map((key) => option(key, providerNames[key])) },
        { name: "label", label: "Nom affiché", value: row?.label },
        { name: "enabled", label: "Partenaire actif", type: "checkbox", value: row?.enabled },
      ] };
    }
    case "offers": {
      const [records, markets, products, providers] = await Promise.all([
        db.listOffers(),
        db.listMarkets(),
        db.listProductNames(),
        db.listProviders(),
      ]);
      const productNames = new Map(products.map(({ slug, name }) => [slug, name]));
      const row = records.find((entry) => entry.id === id);
      let adcomboBlockers: string[] | undefined;
      if (row?.providerKey === "ADCOMBO") {
        adcomboBlockers = adcomboCheckoutBlockers(row);
        if (!await readListing(row.marketCode, row.productSlug)) {
          adcomboBlockers.push("Pour afficher l’offre en boutique, publiez le produit et activez l’offre, le pays et le partenaire.");
        }
      }
      const configured = new Set(markets.map(({ code }) => code));
      const marketOptions = row
        ? markets.filter(({ code }) => code === row.marketCode).map(({ code, name }) => option(code, name))
        : [
          option("", "Choisir un pays"),
          ...markets.map(({ code, name }) => option(code, name)),
          ...listMarketPresets().filter(({ code, currency }) => !configured.has(code) && currency)
            .map(({ code, name }) => option(code, `${name} (${code.toUpperCase()})`)),
        ];
      return {
        records: records.map((entry) => option(entry.id, `${productNames.get(entry.productSlug) ?? entry.productSlug} · ${entry.marketCode.toUpperCase()}`)),
        adcomboBlockers,
        missingDependency: !products.length
          ? { title: "Ajoutez un produit", message: "Créez une fiche produit avant de lui attribuer un tarif.", section: "products", action: "Ajouter un produit" }
          : !providers.length
            ? { title: "Ajoutez un partenaire", message: "Associez un partenaire à votre offre.", section: "providers", action: "Ajouter un partenaire" }
            : undefined,
        fields: [
          { name: "marketCode", label: "Pays", value: row?.marketCode ?? "", options: marketOptions },
          { name: "productSlug", label: "Produit", value: row?.productSlug, options: products.filter(({ slug }) => !row || slug === row.productSlug).map(({ slug, name }) => option(slug, name)) },
          { name: "providerKey", label: "Partenaire", value: row?.providerKey, options: providers.map(({ key, label }) => option(key, label)) },
          { name: "externalId", label: "Identifiant externe", value: row?.externalId, optional: true,
            placeholder: "Facultatif pour la saisie manuelle CODinAfrica" },
          { name: "price", label: "Prix actuel en unité minimale", type: "number", value: row?.price, placeholder: "Ex. franc CFA ou centime" },
          { name: "previousPrice", label: "Ancien prix en unité minimale (facultatif)", type: "number", value: row?.previousPrice ?? undefined, optional: true },
          { name: "active", label: "Offre disponible", type: "checkbox", value: row?.active },
          { name: "manualFulfillment", label: "Accepter les commandes à saisir manuellement dans CODinAfrica", type: "checkbox", value: row?.manualFulfillment },
          { name: "adcomboApi", label: "Autoriser l’envoi par l’API AdCombo pour cette offre", type: "checkbox", value: row?.adcomboApi },
          { name: "adcomboVariantId", label: "Identifiant de variante AdCombo", optional: true,
            value: row?.adcomboVariantId ?? undefined, placeholder: "Requis pour les offres e-commerce AdCombo" },
          { name: "popular", label: "Afficher dans les produits populaires", type: "checkbox", value: row?.popular },
          { name: "isNew", label: "Afficher dans les nouveautés", type: "checkbox", value: row?.isNew },
        ],
      };
    }
    case "campaigns": {
      const [records, offers, products] = await Promise.all([
        db.listCampaigns(),
        db.listOffers(),
        db.listProductNames(),
      ]);
      const productNames = new Map(products.map(({ slug, name }) => [slug, name]));
      const row = records.find((entry) => entry.id === id);
      const config = campaignSchema.safeParse(row?.config).data;
      const preview = config?.preview;
      const overrides = { background: config?.background, foreground: config?.foreground, ...config?.theme };
      const lines = (entries?: readonly (readonly string[])[]) => entries?.map(entry => entry.join(" | ")).join("\n");
      return {
        previewHref: row && preview ? `/admin/campaigns/${encodeURIComponent(row.id)}/preview` : undefined,
        publicHref: row?.published && preview?.published ? `/${row.marketCode}/landing/${encodeURIComponent(row.slug)}` : undefined,
        records: records.map((entry) => option(entry.id, `${entry.slug} · ${entry.marketCode.toUpperCase()}`)),
        missingDependency: offers.length ? undefined : {
          title: "Ajoutez une offre", message: "Chaque page de campagne est liée à une offre.",
          section: "offers", action: "Ajouter une offre",
        },
        fields: [
          { name: "offerId", label: "Offre", value: row?.offerId, options: offers.filter(({ id }) => !row || id === row.offerId).map(({ id, productSlug, marketCode }) => option(id, `${productNames.get(productSlug) ?? productSlug} · ${marketCode.toUpperCase()}`)) },
          { name: "slug", label: "Slug de campagne", value: row?.slug },
          { name: "layout", label: "Mise en page", value: "PREVIEW_V2", options: [option("PREVIEW_V2", "Landing V2")] },
          { name: "title", label: "Titre", value: config?.title },
          { name: "subtitle", label: "Sous-titre", value: config?.subtitle, optional: true },
          { name: "intro", label: "Texte d’introduction", value: config?.intro, type: "textarea" },
          { name: "actionLabel", label: "Texte du bouton", value: config?.actionLabel },
          { name: "font", label: "Police", value: config?.font ?? "SANS", options: [option("SANS", "Inter"), option("SERIF", "Georgia")], legacyOnly: true },
          { name: "campaignMedia", label: "Photos propres à la campagne", type: "media", optional: true,
            value: config?.media?.filter(({ kind }) => kind === "IMAGE").map(({ src }) => src).join("\n"),
            photoColor: config?.media?.find(({ kind }) => kind === "IMAGE")?.photoColor },
          { name: "video", label: "Lien vidéo MP4 ou WebM", value: config?.media?.find(({ kind }) => kind === "VIDEO")?.src, optional: true },
          { name: "details", label: "Détails propres à la campagne", type: "textarea", value: config?.details, optional: true },
          { name: "benefits", label: "Avantages propres à la campagne (un par ligne)", type: "textarea",
            value: config?.benefits?.join("\n"), placeholder: "Titre | Précision facultative", optional: true },
          { name: "mobileOrder", label: "Première section sur mobile", value: config?.mobileOrder ?? "DETAILS", options: [option("DETAILS", "Détails du produit"), option("ORDER", "Formulaire")], legacyOnly: true },
          { name: "motion", label: "Animer l’entrée du visuel", type: "checkbox", value: config?.motion, legacyOnly: true },
          { name: "previewPayment", label: "Mode de paiement affiché", value: preview?.payment, placeholder: "Ex. Pago contra entrega", optional: true, previewOnly: true },
          { name: "previewShipping", label: "Livraison du premier pack", type: "number", value: preview?.shipping ?? 0, previewOnly: true },
          { name: "previewBundles", label: "Autres packs (quantité | prix | livraison)", type: "textarea",
            value: lines(preview?.bundles.map(pack => [pack.quantity, pack.price, pack.shipping].map(String))),
            placeholder: "3 | 33800000 | 0", optional: true, previewOnly: true },
          { name: "previewFields", label: "Champs fictifs (libellé | exemple)", type: "textarea",
            value: lines(preview?.sampleFields), placeholder: "Nombre completo | Andrea Pérez", optional: true, previewOnly: true },
          ...([
            ["previewIngredients", "Ingrédients", preview?.ingredients],
            ["previewSpecifications", "Caractéristiques", preview?.specifications],
            ["previewUsage", "Mode d’emploi", preview?.usage],
            ["previewFaq", "Questions fréquentes", preview?.faq],
          ] as const).map(([name, label, entries]) => ({
            name, label: label + " (titre | texte)", value: lines(entries), type: "textarea" as const, optional: true, previewOnly: true,
          })),
          ...themeKeys.map((key) => ({
            name: `theme-${key}`, label: themeLabels[key], value: overrides[key], placeholder: "#123456", optional: true, themeOption: true,
          })),
          { name: "published", label: "Publiée", type: "checkbox", value: row?.published },
        ],
      };
    }
  }
}
