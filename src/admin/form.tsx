"use client";

import { useActionState, useState } from "react";
import { saveAdminRecord, type AdminState } from "@/admin/actions";
import { PhotoField, type AdminPhoto } from "@/admin/photo-field";
import { Button } from "@/components/ui/button";

export type AdminField = {
  name: string;
  label: string;
  type?: "number" | "checkbox" | "textarea" | "color" | "media";
  value?: string | number | boolean;
  options?: { value: string; label: string }[];
  locked?: boolean;
  optional?: boolean;
  singlePhoto?: boolean;
};

const initialState: AdminState = {};

export function AdminForm({ section, fields }: { section: string; fields: AdminField[] }) {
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
    const result = await saveAdminRecord(previous, data);
    if (result.media) {
      photos.forEach(({ src, file }) => { if (file) URL.revokeObjectURL(src); });
      setPhotos(result.media.map((src) => ({ src })));
    }
    return result;
  }, initialState);
  return <form className="admin-form" action={action}>
    <input type="hidden" name="section" value={section} />
    {fields.map(({ name, label, type, options, value, locked, optional, singlePhoto }) => {
      if (type === "media") return <PhotoField key={name} label={label} photos={photos} onChange={setPhotos} pending={pending} single={singlePhoto} />;
      if (type === "checkbox") return <label className="admin-checkbox" key={name}><input type="checkbox" name={name} defaultChecked={value === true} />{label}</label>;
      const defaultValue = typeof value === "boolean" ? undefined : value;
      return <label className={type === "textarea" ? "field admin-field-wide" : "field"} key={name}>{label}
        {options ? <select name={name} required={!optional} defaultValue={defaultValue}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select> : type === "textarea"
          ? <textarea name={name} defaultValue={defaultValue} required={!optional} />
          : <input name={name} type={type ?? "text"} defaultValue={defaultValue} readOnly={locked} required={!optional} />}
      </label>;
    })}
    <div className="admin-form-footer">
      <Button type="submit" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</Button>
      {state.message && <p className={state.success ? "text-brand" : "form-error"} role="status">{state.message}</p>}
    </div>
  </form>;
}
