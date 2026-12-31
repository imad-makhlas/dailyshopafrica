import { productPalette, readableText, type ThemeOverrides } from "@/domain/product-theme";
import type { LandingTheme } from "./types";

export type LandingPhotoTheme = { src: string; category: string; overrides: ThemeOverrides };

export function landingPalette(category: string, seed?: string, overrides?: ThemeOverrides): LandingTheme {
  const palette = productPalette(category, seed, overrides);
  return {
    paper: palette.background, ink: palette.foreground, muted: palette.foreground, tint: palette.surface,
    line: palette.border, accent: readableText(palette.background, palette.accent), brandDot: palette.accent,
    button: palette.button, buttonText: palette.buttonText, hover: palette.hover, hoverText: palette.hoverText,
    sticky: palette.background,
  };
}
