import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { buttonClass } from "@/components/ui/button";
import { getDb, usesMongo } from "@/data/db";

export const metadata: Metadata = { title: "Simulation terminée" };

export default async function Confirmation({ params, searchParams }: PageProps<"/[country]/confirmation">) {
  const [{ country }, query] = await Promise.all([params, searchParams]);
  const reference = z.uuid().safeParse(query.ref);
  if (!reference.success) notFound();
  if (usesMongo()) {
    const order = await getDb().order.findFirst({ where: { reference: reference.data, offer: { marketCode: country } }, select: { reference: true } });
    if (!order) notFound();
  }
  return <div className="container-shell content-page">
    <p className="eyebrow">Commande de démonstration</p>
    <h1>Simulation terminée.</h1>
    <p className="muted">Aucun paiement ni livraison ne sera effectué.</p>
    <p className="my-4 break-all">Référence {reference.data}</p>
    <Link className={buttonClass()} href={`/${country}/products`}>Retour au catalogue</Link>
  </div>;
}
