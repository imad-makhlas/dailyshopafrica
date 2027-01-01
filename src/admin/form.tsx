"use client";

import { useActionState, useState } from "react";
import { Check, LoaderCircle, Save } from "lucide-react";
import { saveAdminRecord, type AdminState } from "@/admin/actions";
import { PhotoField, type AdminPhoto } from "@/admin/photo-field";
import { readPhotoColor } from "@/admin/product-photo-color";
import type { MarketPreset } from "@/admin/market-presets";
import { AdminCountryPicker } from "@/admin/search-fields";
import { Button } from "@/components/ui/button";
import { isProductVideo } from "@/domain/product-photos";

export type AdminField = {
  name: string;
  label: string;
  type?: "number" | "checkbox" | "textarea" | "color" | "media";
  value?: string | number | boolean;
  options?: { value: string; label: string }[];
  locked?: boolean;
  optional?: boolean;
  singlePhoto?: boolean;
  photoColor?: string;
  themeOption?: boolean;
  placeholder?: string;
  previewOnly?: boolean;
  legacyOnly?: boolean;
};

const initialState: AdminState = {};
const formGroups: Record<string, { label: string; names: string[] }[]> = {
  products: [
    { label: "Fiche produit", names: ["slug", "name", "categorySlug", "description", "features"] },
    { label: "Médias et publication", names: ["media", "themeColor", "published"] },
  ],
  markets: [
    { label: "Marché et devise", names: ["code", "name", "locale", "currency"] },
    { label: "Livraison et disponibilité", names: ["delivery", "active"] },
  ],
  offers: [
    { label: "Produit et marché", names: ["marketCode", "productSlug", "price", "previousPrice", "active"] },
    { label: "Partenaire et transmission", names: ["providerKey", "externalId", "manualFulfillment", "adcomboApi", "adcomboVariantId"] },
    { label: "Mise en avant", names: ["popular", "isNew"] },
  ],
  campaigns: [
    { label: "Page et contenu", names: ["offerId", "slug", "layout", "title", "subtitle", "intro", "actionLabel", "details", "benefits"] },
    { label: "Présentation", names: ["font", "campaignMedia", "video", "mobileOrder", "motion", "published"] },
    { label: "Commande de démonstration", names: ["previewPayment", "previewShipping", "previewBundles", "previewFields"] },
    { label: "Sections de la V2", names: ["previewIngredients", "previewSpecifications", "previewUsage", "previewFaq"] },
  ],
};

export function AdminForm({ section, fields, recordId, countryOptions }: {
  section: string; fields: AdminField[]; recordId?: string; countryOptions?: MarketPreset[];
}) {
  const [countryCode, setCountryCode] = useState("");
  const [offerCountry, setOfferCountry] = useState("");
  const [layout, setLayout] = useState(fields.find(field => field.name === "layout")?.value ?? "EDITORIAL");
  const isPreview = layout === "PREVIEW_V2";
  const country = countryOptions?.find(({ code }) => code === countryCode);
  const mediaField = fields.find(({ type }) => type === "media");
  const [photos, setPhotos] = useState<AdminPhoto[]>(() => {
    const value = mediaField?.value;
    return typeof value === "string" ? value.split("\n").filter(Boolean).map((src) => ({ src })) : [];
  });
  const [state, action, pending] = useActionState(!mediaField ? saveAdminRecord : async (previous: AdminState, data: FormData) => {
    const paths = photos.map(({ src, file }, index) => {
      if (!file) return src;
      const token = `photo:${index}`;
      data.set(token, file);
      return token;
    });
    data.set(mediaField.name, paths.join("\n"));
    if (section === "products" || section === "campaigns") {
      const primary = photos.find(({ src }) => !isProductVideo(src));
      if (primary) {
        const previousPrimary = previous.media?.find((src) => !isProductVideo(src));
        const originalPrimary = String(mediaField.value ?? "").split("\n").find((src) => !isProductVideo(src));
        const previousColor = primary.src === previousPrimary ? previous.photoColor : undefined;
        const originalColor = primary.src === originalPrimary ? mediaField.photoColor : undefined;
        const color = previousColor ?? originalColor ?? await readPhotoColor(primary);
        if (color) data.set("photoColor", color);
      }
    }
    const result = await saveAdminRecord(previous, data);
    if (result.media) {
      photos.forEach(({ src, file }) => { if (file) URL.revokeObjectURL(src); });
      setPhotos(result.media.map((src) => ({ src })));
    }
    return result;
  }, initialState);
  const renderField = ({ name, label, type, options, value, locked, optional, singlePhoto, placeholder, previewOnly, legacyOnly }: AdminField) => {
    if (previewOnly && !isPreview) return null;
    if (legacyOnly && isPreview) return <input key={name} type="hidden" name={name}
      value={typeof value === "string" ? value : ""} />;
    if (countryOptions && name === "code") return <AdminCountryPicker key={name} name={name} label="Pays ou territoire"
      options={countryOptions.map(({ code, name }) => ({ value: code, label: `${name} (${code.toUpperCase()})` }))}
      value={countryCode} onChange={setCountryCode} />;
    if (!recordId && section === "offers" && name === "marketCode" && options) {
      return <AdminCountryPicker key={name} name={name} label={label} options={options} value={offerCountry} onChange={setOfferCountry} />;
    }
    if (type === "media") return <PhotoField key={name} label={label} photos={photos} onChange={setPhotos} pending={pending} single={singlePhoto} />;
    if (type === "checkbox") return <label className="admin-checkbox" key={name}>
      <input type="checkbox" name={name} defaultChecked={value === true} /><span>{label}</span>
    </label>;
    const fromCountry = countryOptions && (name === "name" || name === "locale" || name === "currency") ? name : undefined;
    const defaultValue = fromCountry ? country?.[fromCountry] : typeof value === "boolean" ? undefined : value;
    const wide = type === "textarea" || name === "name" || name === "title";
    return <label className={wide ? "field admin-field-wide" : "field"} key={fromCountry ? name + "-" + countryCode : name}>{label}
      {options ? <select name={name} required={!optional} defaultValue={defaultValue}
        onChange={name === "layout" ? event => setLayout(event.target.value) : undefined}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select> : type === "textarea"
        ? <textarea name={name} defaultValue={defaultValue} required={!optional} placeholder={placeholder} />
        : <input name={name} type={type ?? "text"} defaultValue={defaultValue} readOnly={locked} required={!optional} placeholder={placeholder} />}
    </label>;
  };
  const themeOptions = fields.filter(({ themeOption }) => themeOption);
  const mainFields = fields.filter(({ themeOption }) => !themeOption);
  const groups = (formGroups[section] ?? []).filter(group =>
    group.names.some(name => mainFields.some(field => field.name === name && (!field.previewOnly || isPreview))),
  );
  const ungrouped = mainFields.filter(({ name }) => !groups.some((group) => group.names.includes(name)));
  return <form className="admin-form" action={action}>
    <input type="hidden" name="section" value={section} />
    {recordId && <input type="hidden" name="recordId" value={recordId} />}
    {section === "products" && <p className="muted admin-field-wide">
      La fiche V2 reprend automatiquement les couleurs de la photo principale. Laissez la teinte vide pour conserver ce réglage.
      Dans les caractéristiques, séparez le titre et sa description par « | » pour créer une rubrique détaillée.
    </p>}
    {isPreview && <p className="muted admin-field-wide">
      Utilisez l’aperçu privé pour vérifier la page. Cochez « Publiée » pour personnaliser la fiche V2 de cette offre.
      La page publique affiche le prix de l’offre et utilise le parcours de commande existant. Les packs et frais de
      démonstration servent à l’aperçu privé. Saisissez leurs montants en unité minimale.
    </p>}
    {groups.map(({ label, names }) => <fieldset key={label} className="admin-form-group admin-field-wide">
      <legend>{label}</legend>
      <div className="admin-fields-grid">{names.map((name) => {
        const field = mainFields.find((item) => item.name === name);
        return field && renderField(field);
      })}</div>
    </fieldset>)}
    {ungrouped.map(renderField)}
    {themeOptions.length > 0 && <details className="admin-theme-settings admin-field-wide">
      <summary>Couleurs de la campagne</summary>
      <p className="muted mt-2 text-sm">Les champs vides s’adaptent automatiquement à la photo utilisée.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{themeOptions.map(renderField)}</div>
    </details>}
    <div className="admin-form-footer">
      {state.message && <p className={`admin-form-message ${state.success ? "text-brand" : "form-error"}`} role="status">
        {state.success && <Check size={16} aria-hidden />}{state.message}
      </p>}
      <Button className="admin-save" type="submit" disabled={pending || countryOptions?.length === 0}>
        {pending ? <LoaderCircle size={17} className="motion-safe:animate-spin" aria-hidden /> : <Save size={17} aria-hidden />}
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </div>
  </form>;
}
