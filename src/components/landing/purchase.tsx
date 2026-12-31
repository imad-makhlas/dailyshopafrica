/* eslint-disable @next/next/no-img-element -- Bundle miniatures use the supplier image's natural aspect ratio. */
import { useEffect, useRef, useState, type RefObject } from "react";
import { Icon } from "./icons";
import { closeOnBackdrop } from "./gallery";
import { productName, purchaseSummary, type LandingProduct, type Purchase } from "./types";
import styles from "./landing.module.css";

type Selection = { product: LandingProduct; purchase: Purchase };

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
            {Array.from({ length: product.packPhoto ? 1 : Math.min(pack.quantity, 3) }, (_, i) =>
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

export function StickyPurchaseBar({ product, purchase, buy, trigger }: Selection & {
  buy: () => void; trigger: RefObject<HTMLButtonElement | null>;
}) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!trigger.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), {
      rootMargin: "0px 0px -65px 0px",
    });
    observer.observe(trigger.current);
    return () => observer.disconnect();
  }, [trigger]);
  return <aside id="sticky" className={styles.mobile} hidden={hidden}>
    <div><small>{product.copy.totalWithShipping}</small><strong data-total="">{purchase.total}</strong></div>
    <button className={styles.buy} data-buy="" onClick={buy}><Icon name="bag" />{product.copy.buy}</button>
  </aside>;
}

export function CheckoutModal({ product, purchase, dialog }: Selection & { dialog: RefObject<HTMLDialogElement | null> }) {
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
        <img src={product.shots[0].src} alt="" />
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
      <p className={styles.info}>{copy.notice}</p>
      <form id="form" method="dialog" autoComplete="off" onSubmit={event => {
        event.preventDefault();
        setDone(true);
      }}>
        {product.sampleFields.map(([label, value]) => <label key={label}>{label}<input readOnly value={value} /></label>)}
        <button className={styles.buy} type="submit">{copy.simulate}</button>
      </form>
    </div>
    <div hidden={!done} id="done">
      <p id="done-msg">{done && result}</p><p>{copy.disclaimer}</p>
      <button className={styles.buy} ref={back} data-close="" onClick={close}>{copy.back}</button>
    </div>
  </dialog>;
}
