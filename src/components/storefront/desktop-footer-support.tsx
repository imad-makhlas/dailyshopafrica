"use client";

import Link from "next/link";
import { CreditCard, Headset, Plus, Truck, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { StorefrontCopy } from "@/domain/storefront-copy";
import styles from "./desktop-footer.module.css";

const topics = ["delivery", "payment", "find"] as const;

export function DesktopFooterSupport({ copy, contactHref, helpHref }: {
  copy: Pick<StorefrontCopy, "customerService" | "helpAndContact" | "homeSections">
    & { mobileHome: Pick<StorefrontCopy["mobileHome"], "close"> };
  contactHref: string;
  helpHref: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { services, localDelivery, pay, support } = copy.homeSections;

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 720px)");
    const closeOnMobile = () => { if (mobile.matches) dialog.current?.close(); };
    mobile.addEventListener("change", closeOnMobile);
    return () => mobile.removeEventListener("change", closeOnMobile);
  }, []);

  function openSupport(topic?: "delivery" | "payment") {
    const panel = dialog.current;
    if (!panel) return;
    for (const question of panel.querySelectorAll<HTMLDetailsElement>("details")) {
      question.open = question.dataset.topic === topic;
    }
    panel.showModal();
  }

  return <>
    <nav className={styles.services} aria-label={services}>
      <button type="button" aria-haspopup="dialog" onClick={() => openSupport("delivery")}><Truck aria-hidden />{localDelivery}</button>
      <button type="button" aria-haspopup="dialog" onClick={() => openSupport("payment")}><CreditCard aria-hidden />{pay}</button>
      <button type="button" aria-haspopup="dialog" onClick={() => openSupport()}><Headset aria-hidden />{copy.helpAndContact}</button>
    </nav>
    <dialog ref={dialog} className={styles.supportDialog} aria-labelledby={titleId}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className={styles.supportPanel}>
        <h2 id={titleId}>{copy.customerService}</h2>
        <button className={styles.closeSupport} type="button" aria-label={copy.mobileHome.close}
          onClick={() => dialog.current?.close()}><X size={20} strokeWidth={1.5} aria-hidden /></button>
        {topics.map(topic => <details key={topic} data-topic={topic} name={titleId}>
          <summary>{support[topic].question}<Plus size={21} strokeWidth={1.65} aria-hidden /></summary>
          <p>{support[topic].answer}</p>
        </details>)}
        <div className={styles.supportLinks}>
          <Link href={contactHref} onClick={() => dialog.current?.close()}>{support.contact}</Link>
          <Link href={helpHref} onClick={() => dialog.current?.close()}>{support.help}</Link>
        </div>
      </div>
    </dialog>
  </>;
}
