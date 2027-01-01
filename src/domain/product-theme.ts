type RGB = readonly [number, number, number];

export const themeColorPattern = /^#[a-f0-9]{6}$/i;
export const themeKeys = [
  "primary", "secondary", "accent", "background", "surface", "foreground",
  "button", "border", "gradientStart", "gradientEnd", "hover",
] as const;

export type ThemeOverrides = Partial<Record<(typeof themeKeys)[number], string>>;
export type Palette = Record<(typeof themeKeys)[number], string> & {
  surfaceText: string;
  buttonText: string;
  hoverText: string;
};

const fallbackColors: Record<string, string> = {
  parfums: "#745c48",
  beaute: "#94665f",
  tech: "#46576e",
  maison: "#81654b",
  lifestyle: "#667659",
};

function rgb(hex: string): RGB {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function hex(channels: RGB) {
  return "#" + channels.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("");
}

export function blend(from: string, to: string, amount: number) {
  const a = rgb(from);
  const b = rgb(to);
  const channel = (i: number) => a[i] + (b[i] - a[i]) * amount;
  return hex([channel(0), channel(1), channel(2)]);
}

function luminance(color: string) {
  const linear = rgb(color).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

export function isDarkNeutral(color?: string) {
  if (!color || !themeColorPattern.test(color)) return false;
  const channels = rgb(color);
  return Math.max(...channels) <= 112 && Math.max(...channels) - Math.min(...channels) <= 24;
}

export function isPaleBackground(background: string) {
  return rgb(background).every(channel => channel >= 220);
}

export function readableText(background: string, preferred: string) {
  const lightness = luminance(background);
  const text = luminance(preferred);
  const contrast = (Math.max(lightness, text) + 0.05) / (Math.min(lightness, text) + 0.05);
  if (contrast >= 4.5) return preferred;
  return (lightness + 0.05) / 0.05 >= 1.05 / (lightness + 0.05) ? "#000000" : "#ffffff";
}

export function productPalette(category: string, color?: string, overrides: ThemeOverrides = {}): Palette {
  const fallback = fallbackColors[category];
  const seed = color && themeColorPattern.test(color) ? color : typeof fallback === "string" ? fallback : "#596a5f";
  const pick = (key: keyof ThemeOverrides, value: string) => {
    const override = overrides[key];
    return override && themeColorPattern.test(override) ? override : value;
  };
  const primary = pick("primary", blend(seed, "#222422", 0.32));
  const secondary = pick("secondary", blend(seed, "#ffffff", 0.82));
  const accent = pick("accent", blend(seed, "#b79464", 0.35));
  const background = pick("background", blend(seed, "#fffdfa", 0.94));
  const backgroundIsDark = luminance(background) < 0.18;
  const surface = pick("surface", blend(background, "#ffffff", backgroundIsDark ? 0.09 : 0.72));
  const preferred = pick("foreground", backgroundIsDark ? "#ffffff" : blend(seed, "#191817", 0.86));
  const button = pick("button", primary);
  const border = pick("border", blend(background, preferred, 0.16));
  const hover = pick("hover", blend(button, "#121311", 0.22));
  return {
    primary, secondary, accent, background, surface, button, border, hover,
    foreground: readableText(background, preferred),
    surfaceText: readableText(surface, preferred),
    buttonText: readableText(button, "#ffffff"),
    hoverText: readableText(hover, "#ffffff"),
    gradientStart: pick("gradientStart", secondary),
    gradientEnd: pick("gradientEnd", blend(secondary, seed, 0.36)),
  };
}

function colorDistance(a: RGB, b: RGB) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Estimate the backdrop from the frame and weight distinct, central colors. */
export function extractProductColor(pixels: Uint8ClampedArray, width: number, height: number) {
  if (width < 3 || height < 3 || pixels.length < width * height * 4) return;
  const edges: RGB[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if ((x === 0 || y === 0 || x === width - 1 || y === height - 1) && pixels[i + 3] > 180) {
        edges.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
      }
    }
  }
  const middle = (channel: number) => edges.map((color) => color[channel]).sort((a, b) => a - b)[edges.length >> 1];
  const backdrop: RGB | undefined = edges.length ? [middle(0), middle(1), middle(2)] : undefined;
  const colors = new Map<number, { weight: number; sum: [number, number, number] }>();
  for (let y = 1; y < height - 1; y++) {
    const leftIndex = y * width * 4;
    const rightIndex = leftIndex + (width - 1) * 4;
    const left: RGB = [pixels[leftIndex], pixels[leftIndex + 1], pixels[leftIndex + 2]];
    const right: RGB = [pixels[rightIndex], pixels[rightIndex + 1], pixels[rightIndex + 2]];
    const rowBackdrop = backdrop && pixels[leftIndex + 3] > 180 && pixels[rightIndex + 3] > 180
      && colorDistance(left, backdrop) < 95 && colorDistance(right, backdrop) < 95;

    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      if (pixels[i + 3] < 180) continue;
      const current: RGB = [pixels[i], pixels[i + 1], pixels[i + 2]];
      let distance = backdrop ? colorDistance(current, backdrop) : 85;
      if (rowBackdrop) {
        const position = x / (width - 1);
        const estimate = (channel: number) => left[channel] + (right[channel] - left[channel]) * position;
        distance = Math.min(distance, colorDistance(current, [estimate(0), estimate(1), estimate(2)]));
      }
      if (distance < 32) continue;
      const saturation = Math.max(...current) - Math.min(...current);
      const center = 1 - Math.min(0.85, Math.hypot(x / width - 0.5, y / height - 0.5));
      const highlight = Math.min(...current) > 185 ? 0.65 : 1;
      const weight = center ** 2 * Math.min(distance / 85, 2) * (0.7 + saturation / 140) * highlight;
      const key = (current[0] >> 5) * 64 + (current[1] >> 5) * 8 + (current[2] >> 5);
      const entry = colors.get(key) ?? { weight: 0, sum: [0, 0, 0] };
      entry.weight += weight;
      entry.sum[0] += current[0] * weight;
      entry.sum[1] += current[1] * weight;
      entry.sum[2] += current[2] * weight;
      colors.set(key, entry);
    }
  }
  const clusters = [...colors.values()].sort((a, b) => b.weight - a.weight);
  const [dominant] = clusters;
  if (!dominant || dominant.weight <= width * height * 0.004) return;

  // Prefer a substantial product color over gray highlights or dark shadows.
  const color = clusters.find(({ weight, sum }) => weight >= Math.max(dominant.weight / 4, width * height * 0.004)
    && Math.max(...sum) - Math.min(...sum) >= 14 * weight) ?? dominant;
  const [r, g, b] = color.sum;
  return hex([r / color.weight, g / color.weight, b / color.weight]);
}
