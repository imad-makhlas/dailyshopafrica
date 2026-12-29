"use client";

import Image from "next/image";
import { useState } from "react";
import { Image as ImageIcon, ImageOff, Play } from "lucide-react";
import type { Media } from "@/domain/catalog";
import type { StorefrontCopy } from "@/domain/storefront-copy";
import { usePhotoTheme } from "./product-theme-frame";
import styles from "./product-presentation.module.css";

export function ProductMedia({ media, copy }: { media: Media[]; copy: StorefrontCopy["product"] }) {
  const applyPhotoColor = usePhotoTheme();
  const firstImage = media.find(({ kind }) => kind === "IMAGE");
  const initial = firstImage ?? media[0];
  const [selected, setSelected] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const item = media.find(({ src }) => src === selected) ?? initial;
  return <div className={styles.gallery}>
    <div className={styles.mediaStage}>
      {!item || item.src === failed ? <div className={styles.mediaEmpty}><ImageOff size={26} aria-hidden /> {copy.missingPhoto}</div>
        : item.kind === "IMAGE" ? <Image key={item.src} src={item.src} alt={item.alt} fill preload={!selected}
          sizes="(max-width: 740px) 94vw, (max-width: 1200px) 50vw, 590px"
          onLoad={applyPhotoColor ? (event) => applyPhotoColor(item.src, event.currentTarget) : undefined}
          onError={() => setFailed(item.src)} />
          : <video key={item.src} controls playsInline preload="none" aria-label={item.alt} src={item.src} />}
    </div>
    {media.length > 1 && <ul className={styles.mediaChoices} aria-label={copy.gallery}>
      {media.map((entry, index) => <li key={entry.src}>
        <button type="button"
          aria-pressed={entry.src === item?.src} onClick={() => { setSelected(entry.src); setFailed(undefined); }}>
          {entry.kind === "IMAGE" ? <ImageIcon size={15} aria-hidden /> : <Play size={15} aria-hidden />}
          {entry.kind === "IMAGE" ? `${copy.photo} ${index + 1}` : copy.video}
        </button>
      </li>)}
    </ul>}
  </div>;
}
