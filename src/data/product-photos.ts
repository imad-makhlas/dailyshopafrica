import "server-only";
import type { R2Bucket } from "@cloudflare/workers-types";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  legacyProductMediaPattern, maxPhotoBatchBytes, maxPhotoBytes, maxProductMedia,
  productPhotoKeyPattern, productPhotoPrefix,
} from "@/domain/product-photos";

const cacheControl = "public, max-age=31536000, immutable";

function photoBucket() {
  try {
    return (getCloudflareContext().env as CloudflareEnv & { PRODUCT_IMAGES?: R2Bucket }).PRODUCT_IMAGES;
  } catch {
    return undefined;
  }
}

function detectFormat(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { extension: "jpg", type: "image/jpeg" };
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte)) {
    return { extension: "png", type: "image/png" };
  }
  const header = Buffer.from(bytes.subarray(0, 12)).toString("latin1");
  if (header.startsWith("RIFF") && header.endsWith("WEBP")) return { extension: "webp", type: "image/webp" };
}

export async function saveCatalogMedia(media: string, form: FormData): Promise<{ paths: string[] } | { message: string }> {
  const paths = media.split(/\r?\n/).map((path) => path.trim()).filter(Boolean);
  if (paths.length > maxProductMedia) return { message: "Ajoutez huit médias au maximum." };

  const uploads = new Map<string, File>();
  for (const path of paths) {
    if (legacyProductMediaPattern.test(path)) continue;
    if (path.startsWith(productPhotoPrefix) && productPhotoKeyPattern.test(path.slice(productPhotoPrefix.length))) continue;
    const file = form.get(path);
    if (!/^photo:[0-7]$/.test(path) || !(file instanceof File)) return { message: "Une référence de média est invalide." };
    if (!file.size || file.size > maxPhotoBytes) return { message: "Chaque photo doit faire au maximum 3 Mo." };
    uploads.set(path, file);
  }
  if (!uploads.size) return { paths };
  if ([...uploads.values()].reduce((total, file) => total + file.size, 0) > maxPhotoBatchBytes) {
    return { message: "Les nouvelles photos doivent faire au maximum 8 Mo au total." };
  }

  const bucket = photoBucket();
  if (!bucket) return { message: "Le stockage des photos est indisponible. Utilisez la prévisualisation Cloudflare avec R2." };

  const images = new Map<string, { key: string; bytes: ArrayBuffer; type: string }>();
  for (const [token, file] of uploads) {
    const bytes = await file.arrayBuffer();
    const format = detectFormat(new Uint8Array(bytes));
    if (!format) return { message: "Choisissez des fichiers JPEG, PNG ou WebP." };
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    images.set(token, { key: `${Buffer.from(digest).toString("hex")}.${format.extension}`, bytes, type: format.type });
  }
  for (const { key, bytes, type } of images.values()) {
    await bucket.put(`products/${key}`, bytes, { httpMetadata: { contentType: type, cacheControl } });
  }
  return {
    paths: [...new Set(paths.map((path) => {
      const image = images.get(path);
      return image ? productPhotoPrefix + image.key : path;
    }))],
  };
}

export async function serveProductPhoto(key: string) {
  if (!productPhotoKeyPattern.test(key)) return new Response(null, { status: 404 });
  const photo = await photoBucket()?.get(`products/${key}`);
  if (!photo) return new Response(null, { status: 404 });
  return new Response(photo.body as ReadableStream, {
    headers: {
      "Content-Type": photo.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": cacheControl,
      "Content-Length": String(photo.size),
      "ETag": photo.httpEtag,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
