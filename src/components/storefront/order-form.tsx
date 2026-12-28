"use client";

import { useActionState, useId, useState } from "react";
import { ArrowRight } from "lucide-react";
import { submitOrder } from "./order-actions";
import { Button } from "@/components/ui/button";
import { maxOrderQuantity, orderQuantitySchema, type Attribution, type OrderFormState } from "@/domain/order";
import { formatPrice, type Market } from "@/domain/markets";
import styles from "./order-form.module.css";

const initialState: OrderFormState = {};
const placeholders: Record<string, { city: string; phone: string }> = {
  ci: { city: "Ex. Abidjan", phone: "Ex. 0100000000" },
  bf: { city: "Ex. Ouagadougou", phone: "Ex. 70000000" },
  tg: { city: "Ex. Lomé", phone: "Ex. 90000000" },
};

export function OrderForm({ market, unitPrice, slug, reference, attribution, embedded = false }: {
  market: Market; unitPrice: number; slug: string; reference: string; attribution: Attribution; embedded?: boolean;
}) {
  const [state, action, pending] = useActionState(submitOrder.bind(null, market.code, slug), initialState);
  const [fields, setFields] = useState({ name: "", phone: "", city: "", quantity: "1" });
  const setField = (name: keyof typeof fields, value: string) => setFields((previous) => ({ ...previous, [name]: value }));
  const entries = Object.entries(attribution);
  const hints = placeholders[market.code];
  const quantity = orderQuantitySchema.safeParse(fields.quantity);
  const quantityId = useId();
  return <form action={action} className={`order-form ${styles.form}`} data-embedded={embedded ? "" : undefined}>
    <input type="hidden" name="reference" value={reference} />
    {entries.map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
    <p className={styles.previewNote}>Formulaire en aperçu. Utilisez des coordonnées fictives.</p>
    <fieldset className={styles.fields} aria-label="Coordonnées de commande">
      <label className="field">Nom complet<input name="name" required minLength={2} maxLength={100} autoComplete="off" placeholder="Ex. Camille Dupont" value={fields.name} onChange={(event) => setField("name", event.target.value)} /></label>
      <label className="field">Téléphone<input type="tel" name="phone" required maxLength={20} autoComplete="off" placeholder={hints?.phone ?? "Ex. 0100000000"} value={fields.phone} onChange={(event) => setField("phone", event.target.value)} /></label>
      <div className={styles.lastRow}>
        <label className="field">Ville<input name="city" required minLength={2} maxLength={100} placeholder={hints?.city ?? "Votre ville"} value={fields.city} onChange={(event) => setField("city", event.target.value)} /></label>
        <label className="field">Quantité<input id={quantityId} type="number" name="quantity" required min={1} max={maxOrderQuantity} step={1} inputMode="numeric" value={fields.quantity} onChange={(event) => setField("quantity", event.target.value)} /></label>
      </div>
    </fieldset>
    <dl className={styles.prices}>
      {!embedded && <div><dt>Prix unitaire</dt><dd>{formatPrice(unitPrice, market)}</dd></div>}
      <div><dt>Total estimé</dt><dd><output htmlFor={quantityId} aria-live="polite">{quantity.success ? formatPrice(unitPrice * quantity.data, market) : "—"}</output></dd></div>
    </dl>
    {entries.length > 0 && <label className={styles.consent}>
      <input type="checkbox" name="attributionConsent" /> Autoriser l’enregistrement des paramètres de campagne pour ce test.
    </label>}
    {state.message && <p className="form-error" role="alert">{state.message}</p>}
    <Button className={styles.submit} type="submit" disabled={pending}>{pending ? "Un instant…" : "Continuer"} <ArrowRight size={16} aria-hidden /></Button>
  </form>;
}
