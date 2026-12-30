"use client";

import { useActionState, useState } from "react";
import { saveAdminRecord, type AdminState } from "@/admin/actions";
import { PhotoField, type AdminPhoto } from "@/admin/photo-field";
import { readPhotoColor } from "@/admin/product-photo-color";
import type { MarketPreset } from "@/admin/market-presets";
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
};

const initialState: AdminState = {};

export function AdminForm({ section, fields, recordId, countryOptions }: {
  section: string; fields: AdminField[]; recordId?: string; countryOptions?: MarketPreset[];
}) {
  const [countryCode, setCountryCode] = useState("");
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
  const renderField = ({ name, label, type, options, value, locked, optional, singlePhoto, placeholder }: AdminField) => {
      if (countryOptions && name === "code") return <label className="field admin-field-wide" key={name}>
        Pays ou territoire
        <select name="code" required value={countryCode} onChange={(event) => setCountryCode(event.target.value)}>
          <option value="" disabled>{countryOptions.length ? "Choisir un pays" : "Tous les pays sont configurés"}</option>
          {countryOptions.map(({ code, name }) => <option key={code} value={code}>{name} ({code.toUpperCase()})</option>)}
        </select>
      </label>;
      if (type === "media") return <PhotoField key={name} label={label} photos={photos} onChange={setPhotos} pending={pending} single={singlePhoto} />;
      if (type === "checkbox") return <label className="admin-checkbox" key={name}><input type="checkbox" name={name} defaultChecked={value === true} />{label}</label>;
      const fromCountry = countryOptions && (name === "name" || name === "locale" || name === "currency") ? name : undefined;
      const defaultValue = fromCountry ? country?.[fromCountry] : typeof value === "boolean" ? undefined : value;
      return <label className={type === "textarea" ? "field admin-field-wide" : "field"} key={fromCountry ? name + "-" + countryCode : name}>{label}
        {options ? <select name={name} required={!optional} defaultValue={defaultValue}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select> : type === "textarea"
          ? <textarea name={name} defaultValue={defaultValue} required={!optional} placeholder={placeholder} />
          : <input name={name} type={type ?? "text"} defaultValue={defaultValue} readOnly={locked} required={!optional} placeholder={placeholder} />}
      </label>;
  };
  const themeOptions = fields.filter(({ themeOption }) => themeOption);
  return <form className="admin-form" action={action}>
    <input type="hidden" name="section" value={section} />
    {recordId && <input type="hidden" name="recordId" value={recordId} />}
    {fields.filter(({ themeOption }) => !themeOption).map(renderField)}
    {themeOptions.length > 0 && <details className="admin-field-wide">
      <summary>Couleurs de la campagne</summary>
      <p className="muted mt-2 text-sm">Les champs vides s’adaptent automatiquement à la photo utilisée.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{themeOptions.map(renderField)}</div>
    </details>}
    <div className="admin-form-footer">
      <Button type="submit" disabled={pending || countryOptions?.length === 0}>{pending ? "Enregistrement…" : "Enregistrer"}</Button>
      {state.message && <p className={state.success ? "text-brand" : "form-error"} role="status">{state.message}</p>}
    </div>
  </form>;
}
