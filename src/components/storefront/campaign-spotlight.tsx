"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import type { StorefrontCopy } from "@/domain/storefront-copy";
import { OfferPrice, type DisplayPrices } from "./offer-price";
import { ProductLink } from "./product-link";

type SpotlightProduct = DisplayPrices & { name: string; country: string; image?: string; href: string };

export function CampaignSpotlight({ products, copy, pricing, missingImage }: {
  products: SpotlightProduct[];
  copy: StorefrontCopy["spotlight"];
  pricing: StorefrontCopy["pricing"];
  missingImage: string;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hovered, setHovered] = useState(false);
  const active = index % products.length;
  const product = products[active];

  useEffect(() => {
    if (products.length < 2 || !playing || hovered) return;
    const timer = window.setInterval(() => setIndex(value => (value + 1) % products.length), 7000);
    return () => window.clearInterval(timer);
  }, [products.length, playing, hovered]);

  if (!product) return null;
  return <aside className="campaign-spotlight" aria-labelledby="spotlight-title"
    onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}
    onFocus={event => { if (!event.target.matches("[data-playback]")) setPlaying(false); }}>
    <h2 id="spotlight-title">{copy.title}</h2>
    <div className="spotlight-item" aria-live={playing && !hovered ? "off" : "polite"}>
      <ProductLink className="spotlight-photo" href={product.href} aria-label={product.name}>
        {product.image ? <Image src={product.image} alt="" fill sizes="(max-width: 720px) 85vw, (max-width: 1440px) 22vw, 320px" />
          : <span>{missingImage}</span>}
      </ProductLink>
      <div className="spotlight-details">
        <span>{product.country}</span>
        <h3>{product.name}</h3>
        <p><OfferPrice price={product.price} previousPrice={product.previousPrice} labels={pricing} /></p>
      </div>
      <ProductLink className="button spotlight-link" href={product.href}>{copy.discover}</ProductLink>
    </div>
    {products.length > 1 && <div className="spotlight-controls">
      {products.map(({ href, name }, position) => <button key={href} type="button" aria-label={name}
        aria-current={position === active ? "true" : undefined} onClick={() => { setIndex(position); setPlaying(false); }} />)}
      <button type="button" data-playback aria-label={playing ? copy.pause : copy.play} onClick={() => setPlaying(value => !value)}>
        {playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
      </button>
    </div>}
  </aside>;
}
