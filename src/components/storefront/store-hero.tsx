import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { getStorefrontCopy } from "@/data/storefront-language";

export async function StoreHero({ href }: { href: string }) {
  const { hero } = await getStorefrontCopy();
  return <section className="hero" aria-labelledby="hero-title">
    <Image src="/images/desktop-storefront.webp" alt="" fill sizes="(max-width: 1440px) 90vw, 1312px" />
    <div className="hero-copy">
      <h1 id="hero-title">{hero.title} <em>{hero.emphasis}</em></h1>
      <p className="hero-description">{hero.description}</p>
      <Link className={buttonClass()} href={href}>{hero.explore}</Link>
    </div>
  </section>;
}
