import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { buttonClass } from "@/components/ui/button";
import { usesD1 } from "@/data/d1";
import { orderExistsInMarket } from "@/data/d1-orders";

export const metadata: Metadata = { title: "Aperçu terminé", robots: { index: false, follow: false } };

export default async function Confirmation({ params, searchParams }: PageProps<"/[country]/confirmation">) {
  const [{ country }, query] = await Promise.all([params, searchParams]);
  const reference = z.uuid().safeParse(query.ref);
  if (!reference.success) notFound();
  if (usesD1() && !(await orderExistsInMarket(reference.data, country))) notFound();
  return <div className="container-shell content-page">
    <h1>Aperçu terminé.</h1>
    <p className="muted">Aucune commande n’a été passée.</p>
    <p className="my-4 break-all">Référence {reference.data}</p>
    <Link className={buttonClass()} href={`/${country}/products`}>Retour au catalogue</Link>
  </div>;
}
