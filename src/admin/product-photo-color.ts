import { samplePhotoColor } from "@/lib/photo-color";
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
      return samplePhotoColor(bitmap, bitmap.width, bitmap.height);
    } finally {
      bitmap.close();
    }
  } catch {
    return undefined;
  }
}
