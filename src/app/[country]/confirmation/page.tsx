import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { buttonClass } from "@/components/ui/button";
import { usesD1 } from "@/data/d1";
import { orderExistsInMarket } from "@/data/d1-orders";
import { getStorefrontCopy } from "@/data/storefront-language";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getStorefrontCopy()).order.done, robots: { index: false, follow: false } };
}

export default async function Confirmation({ params, searchParams }: PageProps<"/[country]/confirmation">) {
  const [{ country }, query] = await Promise.all([params, searchParams]);
  const reference = z.uuid().safeParse(query.ref);
  if (!reference.success) notFound();
  if (usesD1() && !(await orderExistsInMarket(reference.data, country))) notFound();
  const { order } = await getStorefrontCopy();
  return <div className="container-shell content-page">
    <h1>{order.done}</h1>
    <p className="muted">{order.noOrder}</p>
    <p className="my-4 break-all">{order.reference} {reference.data}</p>
    <Link className={buttonClass()} href={`/${country}/products`}>{order.back}</Link>
  </div>;
}
