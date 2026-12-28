import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

export function StoreHero({ href }: { href: string }) {
  return <section className="hero" aria-labelledby="hero-title">
    <div className="hero-copy">
      <p className="eyebrow">La sélection DailyShop</p>
      <h1 id="hero-title">Les essentiels,<br />bien choisis.</h1>
      <p className="hero-description">Maison, tech, beauté et lifestyle. Des objets utiles et soignés, pour chaque jour.</p>
      <Link className={buttonClass()} href={href}>Explorer la boutique <ArrowRight size={17} aria-hidden /></Link>
    </div>
    <div className="hero-image">
      <Image src="/images/hero.webp" alt="Céramique et linge écru baignés de lumière naturelle" fill preload sizes="(max-width: 720px) 94vw, (max-width: 1440px) 56vw, 735px" />
    </div>
  </section>;
}
