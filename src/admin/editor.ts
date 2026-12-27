import "server-only";
import type { AdminField } from "@/admin/form";
import { campaignSchema, providerKeys } from "@/domain/catalog";
import { adminCatalog } from "@/admin/catalog-db";

export const adminSections = {
  products: "Produits", categories: "Catégories", markets: "Pays", offers: "Offres & tarifs",
  providers: "Partenaires", campaigns: "Pages de campagne", orders: "Commandes",
} as const;

export type AdminSection = Exclude<keyof typeof adminSections, "orders">;
type RecordLink = { value: string; label: string };
type Editor = {
  records: RecordLink[];
  fields: AdminField[];
  missingDependency?: { title: string; message: string; section: AdminSection; action: string };
};
const option = (value: string, label: string = value) => ({ value, label });

export async function getEditor(section: AdminSection, id: string): Promise<Editor> {
  const db = adminCatalog();
  switch (section) {
    case "products": {
      const [records, categories] = await Promise.all([
        db.products.find().sort({ name: 1 }).map(({ _id, ...product }) => ({ slug: _id, ...product })).toArray(),
        db.categories.find().sort({ name: 1 }).map(({ _id, ...category }) => ({ slug: _id, ...category })).toArray(),
      ]);
      const row = records.find(({ slug }) => slug === id);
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
          { name: "features", label: "Caractéristiques (une par ligne)", type: "textarea", value: row?.features.join("\n"), optional: true },
          { name: "media", label: "Photos du produit", type: "media", value: row?.media.map(({ src }) => src).join("\n"), optional: true },
          { name: "published", label: "Publié", type: "checkbox", value: row?.published },
        ],
      };
    }
    case "categories": {
      const records = await db.categories.find().sort({ name: 1 }).map(({ _id, ...category }) => ({ slug: _id, ...category })).toArray();
      const row = records.find(({ slug }) => slug === id);
      return { records: records.map(({ slug, name }) => option(slug, name)), fields: [
        { name: "slug", label: "Slug", value: row?.slug, locked: Boolean(row) },
        { name: "name", label: "Nom", value: row?.name },
        { name: "image", label: "Image de la catégorie", type: "media", value: row?.image, singlePhoto: true },
      ] };
    }
    case "markets": {
      const records = await db.markets.find().sort({ name: 1 }).map(({ _id, ...market }) => ({ code: _id, ...market })).toArray();
      const row = records.find(({ code }) => code === id);
      return { records: records.map(({ code, name }) => option(code, name)), fields: [
        { name: "code", label: "Code pays (ex. ci)", value: row?.code, locked: Boolean(row) },
        { name: "name", label: "Nom", value: row?.name },
        { name: "locale", label: "Paramètre régional (ex. fr-CI)", value: row?.locale },
        { name: "currency", label: "Devise ISO (ex. XOF)", value: row?.currency },
        { name: "delivery", label: "Conditions de livraison", type: "textarea", value: row?.delivery },
        { name: "active", label: "Pays actif", type: "checkbox", value: row?.active },
      ] };
    }
    case "providers": {
      const records = await db.providers.find().sort({ _id: 1 }).map(({ _id, ...provider }) => ({ key: _id, ...provider })).toArray();
      const row = records.find(({ key }) => key === id);
      return { records: records.map(({ key, label }) => option(key, label)), fields: [
        { name: "key", label: "Adaptateur de démonstration", value: row?.key, options: (row ? [row.key] : [...providerKeys]).map((key) => option(key)) },
        { name: "label", label: "Nom affiché", value: row?.label },
        { name: "enabled", label: "Partenaire actif", type: "checkbox", value: row?.enabled },
      ] };
    }
    case "offers": {
      const [records, markets, products, providers] = await Promise.all([
        db.offers.find().sort({ marketCode: 1, productSlug: 1 }).map(({ _id, ...offer }) => ({ id: _id, ...offer })).toArray(),
        db.markets.find().map(({ _id, name }) => ({ code: _id, name })).toArray(),
        db.products.find().map(({ _id, name }) => ({ slug: _id, name })).toArray(),
        db.providers.find().map(({ _id, label }) => ({ key: _id, label })).toArray(),
      ]);
      const productNames = new Map(products.map(({ slug, name }) => [slug, name]));
      const row = records.find((entry) => entry.id === id);
      return {
        records: records.map((entry) => option(entry.id, `${productNames.get(entry.productSlug) ?? entry.productSlug} · ${entry.marketCode.toUpperCase()}`)),
        missingDependency: !markets.length
          ? { title: "Ajoutez un pays", message: "Une offre doit préciser le pays où elle sera disponible.", section: "markets", action: "Ajouter un pays" }
          : !products.length
            ? { title: "Ajoutez un produit", message: "Créez une fiche produit avant de lui attribuer un tarif.", section: "products", action: "Ajouter un produit" }
            : !providers.length
              ? { title: "Ajoutez un partenaire", message: "Associez un partenaire à votre offre.", section: "providers", action: "Ajouter un partenaire" }
              : undefined,
        fields: [
          { name: "marketCode", label: "Pays", value: row?.marketCode, options: markets.filter(({ code }) => !row || code === row.marketCode).map(({ code, name }) => option(code, name)) },
          { name: "productSlug", label: "Produit", value: row?.productSlug, options: products.filter(({ slug }) => !row || slug === row.productSlug).map(({ slug, name }) => option(slug, name)) },
          { name: "providerKey", label: "Partenaire", value: row?.providerKey, options: providers.map(({ key, label }) => option(key, label)) },
          { name: "externalId", label: "Identifiant externe", value: row?.externalId },
          { name: "price", label: "Prix en unité minimale (ex. franc CFA, centime)", type: "number", value: row?.price },
          { name: "active", label: "Offre disponible", type: "checkbox", value: row?.active },
          { name: "popular", label: "Afficher dans les produits populaires", type: "checkbox", value: row?.popular },
          { name: "isNew", label: "Afficher dans les nouveautés", type: "checkbox", value: row?.isNew },
        ],
      };
    }
    case "campaigns": {
      const [records, offers, products] = await Promise.all([
        db.campaigns.find().sort({ slug: 1 }).map(({ _id, ...campaign }) => ({ id: _id, ...campaign })).toArray(),
        db.offers.find().sort({ productSlug: 1 }).map(({ _id, ...offer }) => ({ id: _id, ...offer })).toArray(),
        db.products.find().project<{ _id: string; name: string }>({ name: 1 }).toArray(),
      ]);
      const productNames = new Map(products.map(({ _id, name }) => [_id, name]));
      const row = records.find((entry) => entry.id === id);
      const config = campaignSchema.safeParse(row?.config).data;
      return {
        records: records.map((entry) => option(entry.id, `${entry.slug} · ${entry.marketCode.toUpperCase()}`)),
        missingDependency: offers.length ? undefined : {
          title: "Ajoutez une offre", message: "Chaque page de campagne est liée à une offre.",
          section: "offers", action: "Ajouter une offre",
        },
        fields: [
          { name: "offerId", label: "Offre", value: row?.offerId, options: offers.filter(({ id }) => !row || id === row.offerId).map(({ id, productSlug, marketCode }) => option(id, `${productNames.get(productSlug) ?? productSlug} · ${marketCode.toUpperCase()}`)) },
          { name: "slug", label: "Slug de campagne", value: row?.slug },
          { name: "layout", label: "Mise en page", value: config?.layout, options: [option("EDITORIAL", "Éditoriale"), option("FEATURE", "Produit")] },
          { name: "title", label: "Titre", value: config?.title },
          { name: "intro", label: "Texte d’introduction", value: config?.intro, type: "textarea" },
          { name: "actionLabel", label: "Texte du bouton", value: config?.actionLabel },
          { name: "font", label: "Police", value: config?.font, options: [option("SANS", "Inter"), option("SERIF", "Georgia")] },
          { name: "background", label: "Fond", type: "color", value: config?.background ?? "#efe3d3" },
          { name: "foreground", label: "Texte", type: "color", value: config?.foreground ?? "#392a21" },
          { name: "published", label: "Publiée", type: "checkbox", value: row?.published },
        ],
      };
    }
  }
}
