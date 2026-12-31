import { extractProductColor } from "@/domain/product-theme";

// A white or transparent perimeter lets the product sit on the campaign backdrop.
export function hasStudioBackdrop(image: HTMLImageElement) {
  try {
    const canvas = document.createElement("canvas");
    const size = 24;
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return false;
    context.drawImage(image, 0, 0, size, size);
    const pixels = context.getImageData(0, 0, size, size).data;
    let transparent = 0;
    let white = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (x && y && x < size - 1 && y < size - 1) continue;
        const i = (y * size + x) * 4;
        if (pixels[i + 3] < 32) transparent++;
        else if (Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) >= 243) white++;
      }
    }
    // Tight cutouts can touch the edges, unlike a solid studio background.
    const perimeter = 4 * (size - 1);
    return transparent >= perimeter * .4 || white >= perimeter * .95;
  } catch {
    return false;
  }
}

export function samplePhotoColor(image: CanvasImageSource, width: number, height: number) {
  if (!width || !height) return;

  try {
    const scale = 56 / Math.max(width, height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return extractProductColor(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
  } catch {
    return undefined;
  }
}
