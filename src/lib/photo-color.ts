import { extractProductColor } from "@/domain/product-theme";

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
