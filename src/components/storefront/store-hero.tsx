import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { getStorefrontCopy } from "@/data/storefront-language";

export async function StoreHero({ href, preload = true }: { href: string; preload?: boolean }) {
  const { hero } = await getStorefrontCopy();
  return <section className="hero" aria-labelledby="hero-title">
    <div className="hero-copy">
      <p className="eyebrow">{hero.selection}</p>
      <h1 id="hero-title">{hero.line1}<br />{hero.line2}</h1>
      <p className="hero-description">{hero.description}</p>
      <Link className={buttonClass()} href={href}>{hero.explore} <ArrowRight size={17} aria-hidden /></Link>
    </div>
    <div className="hero-image">
      <Image src="/images/hero.webp" alt={hero.image} fill preload={preload} sizes="(max-width: 720px) 94vw, (max-width: 1440px) 56vw, 735px" />
    </div>
  </section>;
}
