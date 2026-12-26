import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import { ArrowDown, Check } from "lucide-react";
import { ProductMedia } from "@/components/storefront/product-media";
import { OrderForm } from "@/components/storefront/order-form";
import { buttonClass } from "@/components/ui/button";
import { getCampaign, requireMarket } from "@/data/storefront";
import { formatPrice } from "@/domain/markets";
import { readAttribution } from "@/domain/order";

export async function generateMetadata({ params }: PageProps<"/[country]/landing/[slug]">): Promise<Metadata> {
  const { country, slug } = await params;
  const result = await getCampaign(country, slug);
  if (!result) notFound();
  return { title: result.campaign.title, description: result.campaign.intro, alternates: { canonical: `/${country}/landing/${slug}` } };
}

export default async function Landing({ params, searchParams }: PageProps<"/[country]/landing/[slug]">) {
  const { country, slug } = await params;
  const [market, result, query] = await Promise.all([requireMarket(country), getCampaign(country, slug), searchParams]);
  if (!result) notFound();
  const { listing, campaign } = result;
  const { product } = listing;
  const css = { "--campaign-bg": campaign.background, "--campaign-fg": campaign.foreground } as CSSProperties;
  const media = <ProductMedia product={product} />;
  const features = <ul className="campaign-features">
    {product.features.map((feature) => <li key={feature}><Check size={17} aria-hidden /> {feature}</li>)}
  </ul>;
  const copy = <div className="campaign-copy">
    <p className="campaign-label">{product.name}</p>
    <h1>{campaign.title}</h1><p>{campaign.intro}</p>
    <Link className={buttonClass()} href="#commande">{campaign.actionLabel} <ArrowDown size={15} aria-hidden /></Link>
  </div>;
  const form = <section id="commande" className="campaign-order">
    <h2>Simuler une commande</h2>
    <p>{formatPrice(listing.price, market)} par unité · Prix de démonstration</p>
    <p className="muted">Utilisez des coordonnées fictives pour tester le formulaire.</p>
    <OrderForm code={country} slug={product.slug} reference={randomUUID()} attribution={readAttribution((key) => query[key])} />
  </section>;

  return campaign.layout === "EDITORIAL"
    ? <article className="campaign campaign-editorial" data-font={campaign.font} style={css}>
      <div className="container-shell campaign-spread">{media}{copy}</div>
      <div className="container-shell campaign-follow">
        <section><h2>Les détails</h2><p>{product.description}</p>{features}</section>{form}
      </div>
    </article>
    : <article className="campaign campaign-feature" data-font={campaign.font} style={css}>
      <div className="campaign-dark"><div className="container-shell campaign-spread">{copy}{media}</div></div>
      <div className="container-shell"><div className="campaign-specs">{features}</div>{form}</div>
    </article>;
}
