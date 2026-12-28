import { extractProductColor } from "@/domain/product-theme";
import type { AdminPhoto } from "./photo-field";

export async function readPhotoColor(photo: AdminPhoto) {
  try {
    const file = photo.file ?? await fetch(photo.src, { signal: AbortSignal.timeout(2500) }).then((response) => {
      if (!response.ok) throw new Error("Photo unavailable");
      return response.blob();
    });
    if (!file) return;
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const scale = 56 / Math.max(bitmap.width, bitmap.height);
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return extractProductColor(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
    } finally {
      bitmap.close();
    }
  } catch {
    return undefined;
  }
}
