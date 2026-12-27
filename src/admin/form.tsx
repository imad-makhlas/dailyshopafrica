"use client";

import { useActionState } from "react";
import { saveAdminRecord, type AdminState } from "@/admin/actions";
import { Button } from "@/components/ui/button";

export type AdminField = {
  name: string;
  label: string;
  type?: "number" | "checkbox" | "textarea" | "color";
  value?: string | number | boolean;
  options?: { value: string; label: string }[];
  locked?: boolean;
  optional?: boolean;
};

const initialState: AdminState = {};

export function AdminForm({ section, fields }: { section: string; fields: AdminField[] }) {
  const [state, action, pending] = useActionState(saveAdminRecord, initialState);
  return <form className="admin-form" action={action}>
    <input type="hidden" name="section" value={section} />
    {fields.map(({ name, label, type, options, value, locked, optional }) => {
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
