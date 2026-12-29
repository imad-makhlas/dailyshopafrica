import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { getStorefrontCopy } from "@/data/storefront-language";

export default async function NotFound() {
  const { notFound } = await getStorefrontCopy();
  return <main className="container-shell content-page">
    <p className="eyebrow">{notFound.title}</p>
    <h1>{notFound.message}</h1>
    <Link className={buttonClass()} href="/">{notFound.back}</Link>
  </main>;
}
