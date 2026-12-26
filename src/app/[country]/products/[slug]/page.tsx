import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Breadcrumb } from "@/components/storefront/catalog-view";
import { ProductMedia } from "@/components/storefront/product-media";
import { buttonClass } from "@/components/ui/button";
import { getListing, requireMarket } from "@/data/storefront";
import { formatPrice } from "@/domain/markets";

export async function generateMetadata({ params }: PageProps<"/[country]/products/[slug]">): Promise<Metadata> {
  const { country, slug } = await params;
  const listing = await getListing(country, slug);
  if (!listing) notFound();
  return { title: listing.product.name, description: listing.product.description, alternates: { canonical: `/${country}/products/${slug}` } };
}

export default async function ProductPage({ params }: PageProps<"/[country]/products/[slug]">) {
  const { country, slug } = await params;
  const [market, listing] = await Promise.all([requireMarket(country), getListing(country, slug)]);
  if (!listing) notFound();
  const { product, category, price, campaignSlug } = listing;
  const base = `/${country}`;
  return <div className="container-shell content-page">
    <Breadcrumb links={[{ href: base, label: "Accueil" }, { href: `${base}/categories/${category.slug}`, label: category.name }]} current={product.name} />
    <div className="detail-grid">
      <ProductMedia product={product} />
      <div className="detail-copy">
        <p className="eyebrow">{category.name}</p>
        <h1>{product.name}</h1><p className="detail-price">{formatPrice(price, market)}</p>
        <p className="muted">{product.description}</p>
        <ul className="detail-features">{product.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
        <p className="muted">Produit et prix de démonstration.</p>
        <div className="detail-actions">
          <Link className={buttonClass()} href={`${base}/checkout/${slug}`}>Simuler une commande <ArrowRight size={16} aria-hidden /></Link>
          {campaignSlug && <Link className="text-link" href={`${base}/landing/${campaignSlug}`}>Découvrir le produit</Link>}
        </div>
      </div>
    </div>
  </div>;
}
