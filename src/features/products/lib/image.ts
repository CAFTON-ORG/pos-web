/** Types pos-api accepts for product photos. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** pos-api's limit; photos are shrunk well below it before upload. */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

// Plenty for a product tile or the register, and keeps photos around 100–300 KB.
const MAX_SIDE_PX = 1200;
const QUALITY = 0.85;

export class PhotoError extends Error {}

/**
 * Re-encodes a picked photo so it uploads fast and fits pos-api's limit:
 * scaled down to at most 1200px on its longest side, as WebP (JPEG where the
 * browser can't write WebP). Re-encoding also drops camera metadata such as
 * the GPS location phones embed.
 */
export async function preparePhoto(file: File): Promise<Blob> {
  if (!PHOTO_TYPES.includes(file.type)) throw new PhotoError("Use a JPEG, PNG or WebP image.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file); // Applies the photo's EXIF rotation.
  } catch {
    throw new PhotoError("That image couldn't be read. Try another file.");
  }

  const scale = Math.min(1, MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
  // Browsers that can't write WebP silently return PNG instead; JPEG is smaller.
  let blob = await encode("image/webp");
  if (blob?.type !== "image/webp") blob = await encode("image/jpeg");

  if (!blob) throw new PhotoError("That image couldn't be read. Try another file.");
  if (blob.size > MAX_PHOTO_BYTES) throw new PhotoError("That photo is too large, even after resizing.");
  return blob;
}
