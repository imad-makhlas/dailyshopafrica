import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { getStorefrontCopy } from "@/data/storefront-language";

type FeaturedProduct = {
  name: string;
  category: string;
  price: string;
  image: string;
  href: string;
};

export async function StoreHero({ href, featured }: { href: string; featured?: FeaturedProduct }) {
  const { hero } = await getStorefrontCopy();
  return <section className="hero" aria-labelledby="hero-title" data-featured={Boolean(featured)}>
    <div className="hero-copy">
      <h1 id="hero-title">{hero.title} <em>{hero.emphasis}</em></h1>
      <p className="hero-description">{hero.description}</p>
      <Link className={buttonClass()} href={href}>{hero.explore} <ArrowRight size={17} aria-hidden /></Link>
    </div>
    {featured && <Link className="hero-product" href={featured.href}>
      <div className="hero-product-image">
        <Image src={featured.image} alt="" fill sizes="(max-width: 720px) 90vw, (max-width: 1440px) 49vw, 668px" />
      </div>
      <div className="hero-product-details">
        <div className="hero-product-title">
          <span>{featured.category}</span>
          <strong>{featured.name}</strong>
        </div>
        <span className="hero-product-price">{featured.price}</span>
        <span className="hero-product-arrow"><ArrowUpRight size={18} strokeWidth={1.6} aria-hidden /></span>
      </div>
    </Link>}
  </section>;
}
