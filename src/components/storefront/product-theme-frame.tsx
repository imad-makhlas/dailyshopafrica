"use client";

import { createContext, useContext, useState, type CSSProperties, type ReactNode } from "react";
import type { Campaign } from "@/domain/catalog";
import { isPaleBackground, productPalette, type Palette, type ThemeOverrides } from "@/domain/product-theme";
import { samplePhotoColor } from "@/lib/photo-color";

type AutomaticTheme = { src: string; category: string; overrides: ThemeOverrides };
const PhotoTheme = createContext<((src: string, image: HTMLImageElement) => void) | undefined>(undefined);

export function usePhotoTheme() {
  return useContext(PhotoTheme);
}

export function ProductThemeFrame({ className, palette, automatic, layout, font, motion, children }: {
  className: string;
  palette: Palette;
  automatic?: AutomaticTheme;
  layout: Campaign["layout"] | "STANDARD";
  font?: Campaign["font"];
  motion?: boolean;
  children: ReactNode;
}) {
  const [sample, setSample] = useState<{ src: string; color?: string }>();
  const color = sample?.src === automatic?.src ? sample?.color : undefined;
  const theme = automatic && color ? productPalette(automatic.category, color, automatic.overrides) : palette;
  const style = Object.fromEntries(Object.entries(theme).map(([key, value]) => [`--product-${key}`, value])) as CSSProperties;

  function applyPhotoColor(src: string, image: HTMLImageElement) {
    if (src !== automatic?.src || sample?.src === src) return;
    setSample({ src, color: samplePhotoColor(image, image.naturalWidth, image.naturalHeight) });
  }

  return <article className={className} style={style} data-layout={layout}
    data-pale={isPaleBackground(theme.background) ? "" : undefined}
    data-campaign={layout === "STANDARD" ? undefined : ""} data-font={font} data-motion={motion ? "on" : undefined}>
    <PhotoTheme.Provider value={automatic ? applyPhotoColor : undefined}>{children}</PhotoTheme.Provider>
  </article>;
}
