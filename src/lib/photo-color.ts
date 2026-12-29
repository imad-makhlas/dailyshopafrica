import { extractProductColor } from "@/domain/product-theme";

// Check the outer eighth of the shot before trimming any white space on mobile.
export function hasWhiteBackdrop(image: HTMLImageElement) {
  try {
    const canvas = document.createElement("canvas");
    const size = 24;
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return false;
    context.drawImage(image, 0, 0, size, size);
    const pixels = context.getImageData(0, 0, size, size).data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (x >= 3 && y >= 3 && x < size - 3 && y < size - 3) continue;
        const i = (y * size + x) * 4;
        if (Math.min(pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]) < 243) return false;
      }
    }
    return true;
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
