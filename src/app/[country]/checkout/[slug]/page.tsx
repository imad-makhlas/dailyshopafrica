import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import { Breadcrumb } from "@/components/storefront/catalog-view";
import { OrderForm } from "@/components/storefront/order-form";
import { getListing, requireMarket } from "@/data/storefront";
import { formatPrice } from "@/domain/markets";
import { readAttribution } from "@/domain/order";

export const metadata: Metadata = { title: "Simuler une commande" };

export default async function Checkout({ params, searchParams }: PageProps<"/[country]/checkout/[slug]">) {
  const { country, slug } = await params;
  const [market, listing, query] = await Promise.all([requireMarket(country), getListing(country, slug), searchParams]);
  if (!listing) notFound();
  return <div className="container-shell content-page">
    <Breadcrumb links={[{ href: `/${country}`, label: "Accueil" }, { href: `/${country}/products/${slug}`, label: listing.product.name }]} current="Commande" />
    <h1>Simuler une commande</h1>
    <p className="detail-price">{listing.product.name} · {formatPrice(listing.price, market)} par unité</p>
    <p className="muted mt-2">Renseignez des coordonnées fictives. Cette simulation ne déclenche ni paiement ni livraison.</p>
    <OrderForm code={country} slug={slug} reference={randomUUID()} attribution={readAttribution((key) => query[key])} />
  </div>;
}
