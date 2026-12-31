/* eslint-disable @next/next/no-img-element -- Bundle miniatures use the supplier image's natural aspect ratio. */
import { useActionState, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Icon } from "./icons";
import { closeOnBackdrop } from "./gallery";
import { productName, purchaseSummary, type BundleCheckout, type LandingProduct, type PublicPurchase, type Purchase } from "./types";
import styles from "./landing.module.css";

type Selection = { product: LandingProduct; purchase: Purchase };

export function PurchaseAction({ className, label, href, buy, trigger, children }: {
  className: string; label?: string; href?: string; buy: () => void;
  trigger?: (element: HTMLElement | null) => void; children: ReactNode;
}) {
  return href
    ? <a className={className} aria-label={label} href={href} data-buy="" ref={trigger}>{children}</a>
    : <button className={className} aria-label={label} data-buy="" onClick={buy} ref={trigger}>{children}</button>;
}

export function BundleSelector({ product, purchase, onChoose }: Selection & { onChoose: (index: number) => void }) {
  const { copy, bundles, currency } = product;
  const [expanded, setExpanded] = useState(false);
  return <>
    <div className={styles.selectHead} id="pedido">
      <h2>{copy.choose}</h2><span>{`${copy.pricesIn} ${currency}`}</span>
    </div>
    <div id="packs" role="radiogroup" aria-label={copy.options}>
      {bundles.map((pack, index) => {
        const selected = pack === purchase.pack;
        return <label className={styles.pack} key={pack.label} hidden={!expanded && index >= 2 && !selected}>
          <input type="radio" name="pack" value={index} checked={selected} onChange={() => onChoose(index)} />
          <span className={styles.mini}>
            {product.packImage && Array.from({ length: product.packPhoto ? 1 : Math.min(pack.quantity, 3) }, (_, i) =>
              <img key={i} src={product.packImage} alt="" className={product.packPhoto ? styles.packPhoto : undefined} />)}
          </span>
          <span><b>{pack.label}</b>{pack.subtitle && <small>{pack.subtitle}</small>}</span>
          <span className={styles.amount}>
            <b>{purchaseSummary(product, pack).price}</b>
            {pack.shipping === 0 && <small className={styles.free}>{copy.freeShipping}</small>}
          </span>
        </label>;
      })}
    </div>
    <button className={styles.more} hidden={bundles.length <= 2} aria-expanded={expanded}
      aria-controls="packs" id="show-more" onClick={() => setExpanded(value => !value)}>
      <span>{expanded ? copy.less : copy.more}</span><Icon name="next" />
    </button>
  </>;
}

export function ShippingSummary({ product, purchase }: Selection) {
  return <div className={styles.cost}>
    <Icon name="truck" /><span id="delivery">{product.copy.shipping}</span><b id="shipping">{purchase.shipping}</b>
  </div>;
}

export function StickyPurchaseBar({ product, purchase, buy, trigger, publicPurchase }: Selection & {
  buy: () => void; trigger: RefObject<HTMLElement | null>; publicPurchase?: PublicPurchase;
}) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!trigger.current || !window.IntersectionObserver) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setHidden(visible.size > 0);
    }, {
      rootMargin: "0px 0px -65px 0px",
    });
    observer.observe(trigger.current);
    const order = publicPurchase?.href === "#commande" ? document.getElementById("commande") : undefined;
    if (order) observer.observe(order);
    return () => observer.disconnect();
  }, [trigger, publicPurchase?.href]);
  return <aside id="sticky" className={styles.mobile} hidden={hidden}>
    <div><small>{publicPurchase ? publicPurchase.perUnit : product.copy.totalWithShipping}</small>
      <strong className={publicPurchase ? styles.stickyPrice : undefined} data-total="">
        {publicPurchase ? purchase.price : purchase.total}
      </strong>
    </div>
    <PurchaseAction className={styles.buy} href={publicPurchase?.href} buy={buy} label={publicPurchase ? product.copy.review : undefined}>
      <Icon name="bag" />{product.copy.buy}
    </PurchaseAction>
  </aside>;
}

function BundleOrderForm({ product, purchase, checkout }: Selection & { checkout: BundleCheckout }) {
  const [state, action, pending] = useActionState(checkout.submitAction, {});
  const [contact, setContact] = useState({ name: "", phone: "", city: "" });
  const [consent, setConsent] = useState(false);
  const campaign = Object.entries(checkout.attribution);
  const country = product.country.code;

  return <>
    <p className={styles.info}>
      {product.copy.notice} <a href={`/${country}/privacy`} target="_blank" rel="noopener">{checkout.links.privacy}</a>
      {" · "}<a href={`/${country}/terms`} target="_blank" rel="noopener">{checkout.links.terms}</a>
    </p>
    <form id="form" action={action}>
      <input type="hidden" name="bundleQuantity" value={purchase.pack.quantity} />
      <label>{checkout.fields.name}
        <input name="name" required minLength={2} maxLength={100} autoComplete="name"
          value={contact.name} onChange={event => setContact({ ...contact, name: event.target.value })} />
      </label>
      <label>{checkout.fields.phone}
        <input name="phone" type="tel" required minLength={8} maxLength={20} autoComplete="tel"
          value={contact.phone} onChange={event => setContact({ ...contact, phone: event.target.value })} />
      </label>
      <label>{checkout.fields.city}
        <input name="city" required minLength={2} maxLength={100} autoComplete="address-level2"
          value={contact.city} onChange={event => setContact({ ...contact, city: event.target.value })} />
      </label>
      {campaign.map(([key, value]) => <input key={key} name={key} type="hidden" value={value} />)}
      {campaign.length > 0 && <label className={styles.consent}>
        <input type="checkbox" name="attributionConsent" checked={consent} onChange={event => setConsent(event.target.checked)} />
        {checkout.consent}
      </label>}
      {state.message && <p role="alert" className={styles.error}>{state.message}</p>}
      <button className={styles.buy} type="submit" disabled={pending}>
        {pending ? checkout.pendingLabel : checkout.submitLabel}
      </button>
    </form>
  </>;
}

export function CheckoutModal({ product, purchase, dialog, checkout }: Selection & {
  dialog: RefObject<HTMLDialogElement | null>; checkout?: BundleCheckout;
}) {
  const { copy } = product;
  const [done, setDone] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  const close = () => dialog.current?.close();

  useEffect(() => {
    if (done) {
      dialog.current?.scrollTo(0, 0);
      back.current?.focus();
    }
  }, [done, dialog]);

  function edit() {
    close();
    document.getElementById("pedido")?.scrollIntoView({ block: "start" });
    document.querySelector<HTMLInputElement>("#packs input:checked")?.focus({ preventScroll: true });
  }

  const result = copy.result.replace("{units}", purchase.pack.units).replace("{name}", productName(product))
    .replace("{total}", purchase.total).replace("{currency}", product.currency);
  return <dialog id="checkout" aria-labelledby="dialog-title" ref={dialog}
    onClose={() => setDone(false)} onClick={closeOnBackdrop}>
    <button className={`${styles.circle} ${styles.close}`} data-close="" aria-label={copy.close} onClick={close}>
      <Icon name="x" />
    </button>
    <div className={styles.eyebrow}>{product.payment}</div>
    <h2 id="dialog-title">{done ? copy.complete : copy.order}</h2>
    <div id="review" hidden={done}>
      <div className={styles.line}>
        {product.shots[0] && <img src={product.shots[0].src} alt="" />}
        <div>
          <strong id="orderName">{productName(product)}</strong>
          <p id="count">{purchase.pack.contents}</p>
          <button id="edit" onClick={edit}>{copy.edit}</button>
        </div>
      </div>
      <div className={styles.bill}>
        <p>{copy.items}<b id="items">{purchase.price}</b></p>
        <p>{copy.shipping}<b id="fee">{purchase.shipping}</b></p>
        <p>{copy.totalDue} <b data-total="">{purchase.total}</b></p>
      </div>
      {checkout ? <BundleOrderForm product={product} purchase={purchase} checkout={checkout} /> : <>
        <p className={styles.info}>{copy.notice}</p>
        <form id="form" method="dialog" autoComplete="off" onSubmit={event => {
          event.preventDefault();
          setDone(true);
        }}>
          {product.sampleFields.map(([label, value]) => <label key={label}>{label}<input readOnly value={value} /></label>)}
          <button className={styles.buy} type="submit">{copy.simulate}</button>
        </form>
      </>}
    </div>
    {!checkout && <div hidden={!done} id="done">
      <p id="done-msg">{done && result}</p><p>{copy.disclaimer}</p>
      <button className={styles.buy} ref={back} data-close="" onClick={close}>{copy.back}</button>
    </div>}
  </dialog>;
}
