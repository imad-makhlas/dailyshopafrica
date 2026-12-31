"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import styles from "./product-presentation.module.css";

export function OrderLink({ label, price, unit }: { label: string; price: string; unit: string }) {
  const slot = useRef<HTMLDivElement>(null);
  const [floating, setFloating] = useState(false);

  useEffect(() => {
    const anchor = slot.current;
    const form = document.getElementById("commande");
    if (!anchor || !form || !window.IntersectionObserver) return;
    // Keep a single link and its space in the hero when it moves to the bottom.
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && (entry.target === form || entry.intersectionRatio >= 0.95)) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setFloating(visible.size === 0);
    }, { threshold: [0, 0.95] });
    observer.observe(anchor);
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  return <div ref={slot} className={styles.orderSlot}>
    <div className={styles.orderBar} data-floating={floating || undefined}>
      <div className={styles.unitPrice}><small>{unit}</small><strong>{price}</strong></div>
      <a className={styles.cta} href="#commande">
        <ShoppingBag size={20} strokeWidth={1.75} aria-hidden />
        <span>{label}</span>
        <ArrowRight className={styles.ctaArrow} size={19} aria-hidden />
      </a>
    </div>
  </div>;
}
