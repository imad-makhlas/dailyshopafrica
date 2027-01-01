"use client";

/* eslint-disable @next/next/no-img-element -- Use the original artwork at its supplied aspect ratio. */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { StorefrontDocumentLanguage } from "@/components/storefront/document-language";
import { samplePhotoColor } from "@/lib/photo-color";
import { ProductGallery } from "./gallery";
import { LandingIcons, Icon } from "./icons";
import { BundleSelector, ShippingSummary, StickyPurchaseBar, CheckoutModal, PurchaseAction } from "./purchase";
import { purchaseSummary, type BundleCheckout, type Entry, type FooterLinks, type Heading, type LandingProduct, type PublicPurchase, type Purchase, type Story } from "./types";
import styles from "./landing.module.css";
import { landingPalette } from "./theme";

type ProductProps = { product: LandingProduct };

function Logo({ href }: { href: string }) {
  return <Link href={href} prefetch={false} className={styles.logo}>DailyShop<span>.</span></Link>;
}

export function LandingHeader({ product, homeHref, buy, publicPurchase }: ProductProps & {
  homeHref: string; buy: () => void; publicPurchase?: PublicPurchase;
}) {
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
      <Logo href={homeHref} />
      <nav id="nav" className={open ? styles.show : undefined}>
        <a href="#producto">{copy.product}</a>
        {ingredients && <a href="#ingredientes">{ingredients.nav}</a>}
        {specifications && <a href="#especificaciones">{specifications.nav}</a>}
        {usage && <a href="#uso">{usage.nav}</a>}
        {faq && <a href="#faq">{faq.nav}</a>}
      </nav>
      <div className={styles.controls}>
        <span className={styles.locale}><i />{country.name}</span>
        {(!publicPurchase || publicPurchase.href) &&
          <PurchaseAction className={styles.plain} label={copy.review} href={publicPurchase?.href} buy={buy}><Icon name="bag" /></PurchaseAction>}
      </div>
    </div></header>
  </>;
}

function Title({ text, emphasis }: Heading) {
  return emphasis ? <>{text + " "}<em>{emphasis}</em></> : text;
}

export function ProductBenefits({ product: { benefits, benefitsHeading } }: ProductProps) {
  if (!benefits?.length) return null;
  return <div id="benefits" className={styles.benefits} role={benefitsHeading ? "list" : undefined} aria-label={benefitsHeading}>
    {benefits.map(({ icon, label, note }, index) => <span key={`${index}:${label}`} role={benefitsHeading ? "listitem" : undefined}>
      <Icon name={icon} />{note ? <span className={styles.benefitText}>{label}<small>{note}</small></span> : label}
    </span>)}
  </div>;
}

export function ProductInformation({ product, purchase, buy, trigger, onChoose, publicPurchase }: ProductProps & {
  purchase: Purchase;
  buy: () => void;
  trigger: (element: HTMLElement | null) => void;
  onChoose: (index: number) => void;
  publicPurchase?: PublicPurchase;
}) {
  return <div className={styles.summary}>
    <div className={styles.eyebrow}>
      {product.categoryIcon && <Icon name={product.categoryIcon} />}<span id="category">{product.category}</span>
    </div>
    <h1 id="title"><Title text={product.title} emphasis={product.variant} /></h1>
    <p id="description">{product.description}</p>
    <ProductBenefits product={product} />
    {publicPurchase ? <>
      <p className={`${styles.publicPrice} detail-price`}>
        {publicPurchase.previousPrice && <s>{publicPurchase.previousPrice}</s>}
        <strong>{purchase.price}</strong> <small>{publicPurchase.perUnit}</small>
      </p>
      {publicPurchase.href
        ? <PurchaseAction className={styles.buy} href={publicPurchase.href} buy={buy} trigger={trigger}>
          <Icon name="bag" />{product.copy.buy}
        </PurchaseAction>
        : <div className={styles.unavailable}>
          <p>{publicPurchase.unavailable}</p>
          <a href="#product-help">{publicPurchase.help}</a>
        </div>}
    </> : <>
      <BundleSelector product={product} purchase={purchase} onChoose={onChoose} />
      <ShippingSummary product={product} purchase={purchase} />
      <PurchaseAction className={styles.buy} buy={buy} trigger={trigger}>
        <Icon name="bag" />{product.copy.buy + " "}<span className={styles.sep} /><span data-total="" aria-live="polite">{purchase.total}</span>
      </PurchaseAction>
    </>}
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
    <div className={`${styles.wrap} ${styles.editorial}${story.photo ? "" : " " + styles.textOnly}`}>
      <div className={styles.story}>
        <div className={styles.eyebrow}>{story.eyebrow}</div>
        <h2><Title {...story.heading} /></h2>
        <Accordion group={id === "ingredientes" ? "formula" : "specs"} entries={story.entries} firstOpen />
      </div>
      {story.photo && <img src={story.photo.src} alt={story.photo.alt} loading="lazy" />}
    </div>
  </section>;
}

export function ProductUsage({ story }: { story: Story }) {
  return <section id="uso" className={`${styles.wrap} ${styles.editorial}${story.photo ? "" : " " + styles.textOnly}`}>
    {story.photo && <img src={story.photo.src} alt={story.photo.alt} loading="lazy" />}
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

export function LandingFooter({ product, homeHref, links, helpHref, mobileOnly }: ProductProps & {
  homeHref: string; links?: FooterLinks; helpHref: string; mobileOnly?: boolean;
}) {
  const visibility = mobileOnly ? styles.mobileFooter : undefined;
  if (links) return <footer className={visibility ? `${styles.publicFooter} ${visibility}` : styles.publicFooter}>
    <div className={`${styles.wrap} ${styles.footerRow}`}>
    <div className={styles.footerBrand}>
      <Logo href={homeHref} />
      {product.copy.footer.map(text => <p key={text}>{text}</p>)}
    </div>
    <div className={styles.legalLinks}>
      <a href={helpHref}>{links.help}</a>
      <Link href="/info/privacy" prefetch={false}>{links.privacy}</Link>
      <Link href="/info/terms" prefetch={false}>{links.terms}</Link>
    </div>
  </div></footer>;

  return <footer className={visibility}><div className={styles.wrap}>
    <Logo href={homeHref} />
    {product.copy.footer.map(text => <p key={text}>{text}</p>)}
  </div></footer>;
}

export function MasterLanding({
  product, homeHref = "/", marketLocale, publicPurchase, bundleCheckout, galleryExtras, order, supportingContent, recommendations, desktopFooter,
}: ProductProps & {
  homeHref?: string; marketLocale?: string; recommendations?: ReactNode; desktopFooter?: ReactNode;
  publicPurchase?: PublicPurchase; bundleCheckout?: BundleCheckout; galleryExtras?: ReactNode; order?: ReactNode; supportingContent?: ReactNode;
}) {
  const [chosen, setChosen] = useState(0);
  const [photoColor, setPhotoColor] = useState<string>();
  const sampled = useRef<string>(null);
  const purchase = purchaseSummary(product, product.bundles[chosen]);
  const trigger = useRef<HTMLElement | null>(null);
  const saveTrigger = useCallback((element: HTMLElement | null) => { trigger.current = element; }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const language = product.contentLanguage ?? product.locale;

  function buy() {
    if (!dialog.current) return;
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }
  const automatic = product.photoTheme;
  function handlePhoto(src: string, image: HTMLImageElement) {
    if (src !== automatic?.src || sampled.current === src) return;
    sampled.current = src;
    setPhotoColor(samplePhotoColor(image, image.naturalWidth, image.naturalHeight));
  }
  const palette = automatic && photoColor ? landingPalette(automatic.category, photoColor, automatic.overrides) : product.theme;
  const theme = Object.fromEntries(Object.entries({ ...palette, flag: product.country.flag })
    .map(([key, value]) => [`--${key}`, value])) as CSSProperties;
  return <><div id="inicio" lang={language} className={styles.landing} style={theme}>
    <StorefrontDocumentLanguage language={language}
      marketCode={marketLocale ? product.country.code : undefined} marketLocale={marketLocale} />
    <LandingIcons />
    <LandingHeader product={product} homeHref={homeHref} buy={buy} publicPurchase={publicPurchase} />
    <main id="contenu">
      <section className={`${styles.wrap} ${styles.hero}`} id="producto">
        <ProductGallery product={product} extras={galleryExtras} onPhoto={handlePhoto} />
        <ProductInformation product={product} purchase={purchase} trigger={saveTrigger} buy={buy}
          onChoose={setChosen} publicPurchase={publicPurchase} />
      </section>
      {order && <div className={`${styles.wrap} ${styles.storeSection}`}>{order}</div>}
      {product.ingredients && <ProductIngredients story={product.ingredients} />}
      {product.specifications && <ProductIngredients story={product.specifications} id="especificaciones" />}
      {product.usage && <ProductUsage story={product.usage} />}
      {product.faq && <ProductFAQ faq={product.faq} />}
      {(supportingContent || recommendations) && <div className={`${styles.wrap} ${styles.storeSection}`}>
        {supportingContent}
        {recommendations}
      </div>}
    </main>
    <LandingFooter product={product} homeHref={homeHref} links={product.footerLinks ?? publicPurchase} mobileOnly={!!desktopFooter}
      helpHref={supportingContent ? "#product-help" : "/help"} />
    {(!publicPurchase || publicPurchase.href) &&
      <StickyPurchaseBar product={product} purchase={purchase} buy={buy} trigger={trigger} publicPurchase={publicPurchase} />}
    {!publicPurchase && <CheckoutModal product={product} purchase={purchase} dialog={dialog} checkout={bundleCheckout} />}
  </div>{desktopFooter && <div className={styles.desktopFooter}>{desktopFooter}</div>}</>;
}
