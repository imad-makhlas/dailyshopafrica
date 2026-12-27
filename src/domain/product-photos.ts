export const maxProductMedia = 8;
export const maxPhotoBytes = 3 * 1024 * 1024;
export const maxPhotoBatchBytes = 8 * 1024 * 1024;
export const photoAccept = "image/jpeg,image/png,image/webp";
export const productPhotoPrefix = "/media/products/";
export const productPhotoKeyPattern = /^[a-f0-9]{64}\.(jpg|png|webp)$/;
export const legacyProductMediaPattern = /^\/images\/[a-z0-9_-]+\.(webp|avif|png|jpe?g|mp4|webm)$/i;
export const isProductVideo = (src: string) => /\.(mp4|webm)$/i.test(src);
