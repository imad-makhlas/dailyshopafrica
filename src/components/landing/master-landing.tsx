"use client";

/* eslint-disable @next/next/no-img-element -- Use the original artwork at its supplied aspect ratio. */
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { ProductGallery } from "./gallery";
import { LandingIcons, Icon } from "./icons";
import { BundleSelector, ShippingSummary, StickyPurchaseBar, CheckoutModal } from "./purchase";
import { purchaseSummary, type Entry, type Heading, type LandingProduct, type Purchase, type Story } from "./types";
import styles from "./landing.module.css";

type ProductProps = { product: LandingProduct };

function Logo() {
  return <a href="#inicio" className={styles.logo}>DailyShop<span>.</span></a>;
}

export function LandingHeader({ product, buy }: ProductProps & { buy: () => void }) {
  const { copy, banner, country, ingredients, specifications, usage, faq } = product;
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: MouseEvent) {
      if (!toggle.current || !event.composedPath().includes(toggle.current)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("click", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <>
    {banner && <div className={styles.banner}><Icon name="truck" />{banner}</div>}
    <header><div className={`${styles.wrap} ${styles.bar}`}>
      <button className={`${styles.mobile} ${styles.plain}`} id="hamburger" ref={toggle}
        aria-label={open ? copy.closeMenu : copy.openMenu} aria-expanded={open} aria-controls="nav"
        onClick={() => setOpen(value => !value)}>
        <Icon name={open ? "x" : "menu"} />
      </button>
      <Logo />
      <nav id="nav" className={open ? styles.show : undefined}>
        <a href="#producto">{copy.product}</a>
        {ingredients && <a href="#ingredientes">{ingredients.nav}</a>}
        {specifications && <a href="#especificaciones">{specifications.nav}</a>}
        {usage && <a href="#uso">{usage.nav}</a>}
        {faq && <a href="#faq">{faq.nav}</a>}
      </nav>
      <div className={styles.controls}>
        <span className={styles.locale}><i />{country.name}</span>
        <button className={styles.plain} aria-label={copy.review} data-buy="" onClick={buy}><Icon name="bag" /></button>
      </div>
    </div></header>
  </>;
}

function Title({ text, emphasis }: Heading) {
  return emphasis ? <>{text + " "}<em>{emphasis}</em></> : text;
}

export function ProductBenefits({ product: { benefits } }: ProductProps) {
  if (!benefits?.length) return null;
  return <div id="benefits" className={styles.benefits}>
    {benefits.map(({ icon, label }) => <span key={label}><Icon name={icon} />{label}</span>)}
  </div>;
}

export function ProductInformation({ product, purchase, buy, trigger, onChoose }: ProductProps & {
  purchase: Purchase;
  buy: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
  onChoose: (index: number) => void;
}) {
  return <div className={styles.summary}>
    <div className={styles.eyebrow}>
      {product.categoryIcon && <Icon name={product.categoryIcon} />}<span id="category">{product.category}</span>
    </div>
    <h1 id="title"><Title text={product.title} emphasis={product.variant} /></h1>
    <p id="description">{product.description}</p>
    <ProductBenefits product={product} />
    <BundleSelector product={product} purchase={purchase} onChoose={onChoose} />
    <ShippingSummary product={product} purchase={purchase} />
    <button className={styles.buy} data-buy="" onClick={buy} ref={trigger}>
      <Icon name="bag" />{product.copy.buy + " "}<span className={styles.sep} /><span data-total="" aria-live="polite">{purchase.total}</span>
    </button>
    {product.confirmation && <div className={styles.call}><Icon name="tel" />{product.confirmation}</div>}
  </div>;
}

function Accordion({ group, entries, firstOpen = false }: { group: string; entries: readonly Entry[]; firstOpen?: boolean }) {
  return <div id={group}>
    {entries.map(([title, text], i) => <details key={title} name={group} open={firstOpen && i === 0}>
      <summary>{title}</summary><p>{text}</p>
    </details>)}
  </div>;
}

export function ProductIngredients({ story, id = "ingredientes" }: { story: Story; id?: string }) {
  return <section id={id} className={styles.tint}>
    <div className={`${styles.wrap} ${styles.editorial}`}>
      <div className={styles.story}>
        <div className={styles.eyebrow}>{story.eyebrow}</div>
        <h2><Title {...story.heading} /></h2>
        <Accordion group={id === "ingredientes" ? "formula" : "specs"} entries={story.entries} firstOpen />
      </div>
      <img src={story.photo.src} alt={story.photo.alt} loading="lazy" />
    </div>
  </section>;
}

export function ProductUsage({ story }: { story: Story }) {
  return <section id="uso" className={`${styles.wrap} ${styles.editorial}`}>
    <img src={story.photo.src} alt={story.photo.alt} loading="lazy" />
    <div className={styles.story}>
      <div className={styles.eyebrow}>{story.eyebrow}</div>
      <h2><Title {...story.heading} /></h2>
      <ol id="steps">{story.entries.map(([title, text]) => <li key={title}><b>{title}</b><p>{text}</p></li>)}</ol>
    </div>
  </section>;
}

export function ProductFAQ({ faq }: { faq: NonNullable<LandingProduct["faq"]> }) {
  return <section className={`${styles.faq} ${styles.wrap}`} id="faq">
    <h2><Title {...faq.heading} /></h2>
    <Accordion group="questions" entries={faq.entries} />
  </section>;
}

export function LandingFooter({ product }: ProductProps) {
  return <footer><div className={styles.wrap}>
    <Logo />
    {product.copy.footer.map(text => <p key={text}>{text}</p>)}
  </div></footer>;
}

export function MasterLanding({ product }: ProductProps) {
  const [chosen, setChosen] = useState(0);
  const purchase = purchaseSummary(product, product.bundles[chosen]);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  // The preview has its own locale. Leave the visitor's store preference untouched.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = product.locale;
    return () => { root.lang = previous; };
  }, [product.locale]);

  function buy() {
    if (!dialog.current) return;
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }
  const theme = Object.fromEntries(Object.entries({ ...product.theme, flag: product.country.flag })
    .map(([key, value]) => [`--${key}`, value])) as CSSProperties;
  return <div id="inicio" lang={product.locale} className={styles.landing} style={theme}>
    <LandingIcons />
    <LandingHeader product={product} buy={buy} />
    <main>
      <section className={`${styles.wrap} ${styles.hero}`} id="producto">
        <ProductGallery product={product} />
        <ProductInformation product={product} purchase={purchase} trigger={trigger} buy={buy} onChoose={setChosen} />
      </section>
      {product.ingredients && <ProductIngredients story={product.ingredients} />}
      {product.specifications && <ProductIngredients story={product.specifications} id="especificaciones" />}
      {product.usage && <ProductUsage story={product.usage} />}
      {product.faq && <ProductFAQ faq={product.faq} />}
    </main>
    <LandingFooter product={product} />
    <StickyPurchaseBar product={product} purchase={purchase} buy={buy} trigger={trigger} />
    <CheckoutModal product={product} purchase={purchase} dialog={dialog} />
  </div>;
}
