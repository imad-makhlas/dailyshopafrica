import { blend, isDarkNeutral, isPaleBackground, productPalette, readableText, type ThemeOverrides } from "@/domain/product-theme";
import type { LandingTheme } from "./types";

export type LandingPhotoTheme = { src: string; category: string; overrides: ThemeOverrides };

export function landingPalette(category: string, seed?: string, overrides?: ThemeOverrides): LandingTheme {
  // Dark neutral packaging stays on white, including legacy dark campaign backdrops.
  const whitePaper = isDarkNeutral(seed) && (!overrides?.background || isDarkNeutral(overrides.background));
  const palette = productPalette(category, seed, whitePaper
    ? { ...overrides, background: "#ffffff", foreground: "#1b1d20" }
    : overrides);
  const { background, primary, foreground, button, buttonText } = palette;
  // Retain the hue of light packaging when darkening text for contrast.
  const ink = (color: string) => {
    for (const amount of [0, .2, .4, .6, .8]) {
      const candidate = blend(color, foreground, amount);
      if (readableText(background, candidate) === candidate) return candidate;
    }
    return foreground;
  };
  const forest = ink(primary);
  const tint = overrides?.surface ?? blend(background, palette.secondary, .45);
  return {
    forest, paper: background, ink: foreground, muted: ink(blend(foreground, background, .23)), tint,
    line: palette.border, accent: ink(overrides?.accent ?? primary), brandDot: palette.accent,
    selected: blend(background, forest, .06), free: blend(background, forest, .1),
    button, buttonText, hover: palette.hover, hoverText: palette.hoverText, sticky: background,
    banner: isPaleBackground(forest) ? button : forest,
    bannerText: isPaleBackground(forest) ? buttonText : readableText(forest, "#ffffff"),
    surfaceText: readableText(tint, foreground), surfaceHeading: readableText(tint, forest),
  };
}
