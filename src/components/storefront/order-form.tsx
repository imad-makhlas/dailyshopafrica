"use client";

import { useActionState, useState } from "react";
import { ArrowRight } from "lucide-react";
import { submitOrder } from "./order-actions";
import { Button } from "@/components/ui/button";
import type { Attribution, OrderFormState } from "@/domain/order";

const initialState: OrderFormState = {};

export function OrderForm({ code, slug, reference, attribution }: { code: string; slug: string; reference: string; attribution: Attribution }) {
  const [state, action, pending] = useActionState(submitOrder.bind(null, code, slug), initialState);
  const [fields, setFields] = useState({ name: "", phone: "", city: "", quantity: "1" });
  const setField = (name: keyof typeof fields, value: string) => setFields((previous) => ({ ...previous, [name]: value }));
  const entries = Object.entries(attribution);
  return <form action={action} className="order-form">
    <input type="hidden" name="reference" value={reference} />
    {entries.map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
    <label className="field">Nom fictif<input name="name" required minLength={2} maxLength={100} placeholder="Ex. Client Démo" value={fields.name} onChange={(event) => setField("name", event.target.value)} /></label>
    <label className="field">Téléphone fictif<input type="tel" name="phone" required maxLength={20} placeholder="Ex. 0100000000" value={fields.phone} onChange={(event) => setField("phone", event.target.value)} /></label>
    <label className="field">Ville<input name="city" required minLength={2} maxLength={100} placeholder="Ex. Abidjan" value={fields.city} onChange={(event) => setField("city", event.target.value)} /></label>
    <label className="field">Quantité<input type="number" name="quantity" required min={1} max={5} value={fields.quantity} onChange={(event) => setField("quantity", event.target.value)} /></label>
    {entries.length > 0 && <label className="flex items-start gap-2 text-sm">
      <input className="mt-1" type="checkbox" name="attributionConsent" /> Autoriser l’enregistrement des paramètres de campagne pour ce test.
    </label>}
    {state.message && <p className="form-error" role="alert">{state.message}</p>}
    <Button type="submit" disabled={pending}>{pending ? "Simulation en cours…" : "Confirmer la simulation"} <ArrowRight size={16} aria-hidden /></Button>
  </form>;
}
