import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import { Breadcrumb } from "@/components/storefront/catalog-view";
import { OrderForm } from "@/components/storefront/order-form";
import { getListing, requireMarket } from "@/data/storefront";
import { getStorefrontCopy } from "@/data/storefront-language";
import { formatPrice, marketHomePath } from "@/domain/markets";
import { readAttribution } from "@/domain/order";
import { checkoutMode } from "@/integrations/checkout-mode";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getStorefrontCopy()).product.orderHeading, robots: { index: false, follow: false } };
}

export default async function Checkout({ params, searchParams }: PageProps<"/[country]/checkout/[slug]">) {
  const { country, slug } = await params;
  const [market, listing, query, t] = await Promise.all([requireMarket(country), getListing(country, slug), searchParams, getStorefrontCopy()]);
  if (!listing) notFound();
  return <div className="container-shell content-page">
    <Breadcrumb links={[{ href: marketHomePath(country), label: t.home }, { href: `/${country}/products/${slug}`, label: listing.product.name }]} current={t.product.orderHeading} />
    <h1>{t.product.orderHeading}</h1>
    <p className="detail-price">{listing.product.name} · {formatPrice(listing.price, market)} {t.product.perUnit}</p>
    <OrderForm market={market} unitPrice={listing.price} slug={slug} reference={randomUUID()} attribution={readAttribution((key) => query[key])}
      copy={t.order} mode={checkoutMode(listing.offer)} pagePath={`/${country}/checkout/${slug}`} />
  </div>;
}
