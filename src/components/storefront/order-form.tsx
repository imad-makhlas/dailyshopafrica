"use client";

import { useActionState, useCallback, useId, useState } from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { submitOrder } from "./order-actions";
import { Button } from "@/components/ui/button";
import { maxOrderQuantity, orderQuantitySchema, type Attribution, type CheckoutMode, type OrderFormState } from "@/domain/order";
import { formatPrice, type Market } from "@/domain/markets";
import type { StorefrontCopy } from "@/domain/storefront-copy";
import styles from "./order-form.module.css";

const initialState: OrderFormState = {};
const placeholders: Record<string, { city: string; phone: string }> = {
  ci: { city: "Abidjan", phone: "0100000000" },
  co: { city: "Bogotá", phone: "3000000000" },
  bf: { city: "Ouagadougou", phone: "70000000" },
  tg: { city: "Lomé", phone: "90000000" },
};

export function OrderForm({ market, unitPrice, slug, reference, attribution, copy, mode, pagePath, embedded = false }: {
  market: Market; unitPrice: number; slug: string; reference: string; attribution: Attribution;
  copy: StorefrontCopy["order"]; mode: CheckoutMode; pagePath: string; embedded?: boolean;
}) {
  const manual = mode === "codinafrica";
  const demo = mode === "simulation";
  const [state, action, pending] = useActionState(
    submitOrder.bind(null, market.code, slug, reference, mode, unitPrice, pagePath),
    initialState,
  );
  const [fields, setFields] = useState({ name: "", phone: "", address: "", city: "", quantity: "1" });
  // A customer can type into the server-rendered form before React takes over.
  const captureInitialFields = useCallback((form: HTMLFormElement | null) => {
    if (!form) return;
    const values = new FormData(form);
    const initial = {
      name: String(values.get("name") ?? ""),
      phone: String(values.get("phone") ?? ""),
      address: String(values.get("address") ?? ""),
      city: String(values.get("city") ?? ""),
      quantity: String(values.get("quantity") ?? "1"),
    };
    if (initial.name || initial.phone || initial.address || initial.city || initial.quantity !== "1") {
      setFields(initial);
    }
  }, []);
  const setField = (name: keyof typeof fields, value: string) => setFields((previous) => ({ ...previous, [name]: value }));
  const entries = Object.entries(attribution);
  const hints = placeholders[market.code];
  const quantity = orderQuantitySchema.safeParse(fields.quantity);
  const quantityId = useId();
  const count = quantity.success ? quantity.data : undefined;
  return <form ref={captureInitialFields} action={action} className={`order-form ${styles.form}`} data-embedded={embedded ? "" : undefined}>
    <input type="hidden" name="reference" value={reference} />
    {entries.map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
    <p className={styles.deliveryNote}>{demo ? copy.previewNote : manual ? copy.deliveryNote : copy.adcomboNote}
      {!demo && <> <a className="underline" href={`/${market.code}/privacy`}>{copy.privacyLink}</a></>}
      {mode === "adcombo" && <> <a className="underline" href={`/${market.code}/terms`}>{copy.termsLink}</a></>}
    </p>
    <fieldset className={styles.fields} aria-label={copy.contact}>
      <label className="field">{copy.name}<input name="name" required minLength={2} maxLength={100} autoComplete={demo ? "off" : "name"} placeholder={demo ? copy.nameHint : undefined} value={fields.name} onChange={(event) => setField("name", event.target.value)} /></label>
      <label className="field">{copy.phone}<input type="tel" name="phone" required maxLength={20} autoComplete={demo ? "off" : "tel"} placeholder={hints ? `${copy.example} ${hints.phone}` : undefined} value={fields.phone} onChange={(event) => setField("phone", event.target.value)} /></label>
      {manual && <label className="field">{copy.address}<input name="address" required maxLength={250}
        autoComplete="street-address" value={fields.address} onChange={(event) => setField("address", event.target.value)} /></label>}
      <div className={styles.lastRow}>
        <label className="field">{copy.city}<input name="city" required minLength={2} maxLength={100} autoComplete={demo ? "off" : "address-level2"} placeholder={hints ? `${copy.example} ${hints.city}` : copy.cityHint} value={fields.city} onChange={(event) => setField("city", event.target.value)} /></label>
        <div className={`field ${styles.quantity}`}>
          <label htmlFor={quantityId}>{copy.quantity}</label>
          <div>
            <button type="button" aria-label={copy.decrease} disabled={count === 1}
              onClick={() => setField("quantity", String(count ? count - 1 : 1))}><Minus size={18} aria-hidden /></button>
            <input id={quantityId} type="number" name="quantity" required min={1} max={maxOrderQuantity} step={1} inputMode="numeric" value={fields.quantity} onChange={(event) => setField("quantity", event.target.value)} />
            <button type="button" aria-label={copy.increase} disabled={count === maxOrderQuantity}
              onClick={() => setField("quantity", String(count ? count + 1 : 1))}><Plus size={18} aria-hidden /></button>
          </div>
        </div>
      </div>
    </fieldset>
    <dl className={styles.prices}>
      {!embedded && <div><dt>{copy.unitPrice}</dt><dd>{formatPrice(unitPrice, market)}</dd></div>}
      <div><dt>{copy.total}</dt><dd><output htmlFor={quantityId} aria-live="polite">{quantity.success ? formatPrice(unitPrice * quantity.data, market) : "—"}</output></dd></div>
    </dl>
    {entries.length > 0 && <label className={styles.consent}>
      <input type="checkbox" name="attributionConsent" /> {demo ? copy.consent : copy.deliveryConsent}
    </label>}
    {state.message && <p className="form-error" role="alert">{state.message}</p>}
    <Button className={styles.submit} type="submit" disabled={pending}>
      {pending ? copy.pending : demo ? copy.submit : copy.sendOrder} <ArrowRight size={16} aria-hidden />
    </Button>
  </form>;
}
