import Image from "next/image";
import type { Product } from "@/domain/catalog";

export function ProductMedia({ product }: { product: Product }) {
  return <div className="detail-gallery">
    {product.media.map((item, index) => item.kind === "IMAGE"
      ? <div className="detail-image" key={item.src}><Image src={item.src} alt={item.alt} fill preload={index === 0} sizes="(max-width: 720px) 94vw, 46vw" /></div>
      : <video key={item.src} controls preload="none" aria-label={item.alt} src={item.src} />)}
    {product.media.length === 0 && <div className="detail-image">Photo à venir</div>}
  </div>;
}
