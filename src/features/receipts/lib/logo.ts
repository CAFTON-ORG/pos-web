import { MAX_PHOTO_BYTES, PHOTO_TYPES, PhotoError } from "@/features/products/lib/image";

// Thermal printers print dots, black or nothing, about 8 to the millimetre:
// 384 dots is the 48 mm a 58 mm roll prints, so the logo is never scaled up.
const MAX_WIDTH_DOTS = 384;
// Logos are wide; a tall one would push the receipt down.
const MAX_HEIGHT_DOTS = 160;

/**
 * Turns a picked logo into what a receipt printer can print: shrunk to the
 * roll's dots, on white (no transparency), and black and white only, with the
 * greys dithered (Floyd–Steinberg) the way the printer would have to anyway,
 * so the preview shows what will come out. Saved as PNG, which is lossless and
 * small for two colours.
 */
export async function prepareLogo(file: File): Promise<Blob> {
  if (!PHOTO_TYPES.includes(file.type)) throw new PhotoError("Use a JPEG, PNG or WebP image.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError("That image couldn't be read. Try another file.");
  }

  const scale = Math.min(1, MAX_WIDTH_DOTS / bitmap.width, MAX_HEIGHT_DOTS / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  dither(image);
  context.putImageData(image, 0, 0);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new PhotoError("That image couldn't be read. Try another file.");
  if (blob.size > MAX_PHOTO_BYTES) throw new PhotoError("That logo is too large, even after resizing.");
  return blob;
}

/** Floyd–Steinberg, in place: every pixel ends up black or white, its error spread to the ones not yet done. */
function dither({ data, width, height }: ImageData) {
  const grey = new Float32Array(width * height);
  for (let i = 0; i < grey.length; i++) {
    grey[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const value = grey[i] < 128 ? 0 : 255;
      const error = grey[i] - value;
      grey[i] = value;
      if (x + 1 < width) grey[i + 1] += (error * 7) / 16;
      if (y + 1 < height) {
        if (x > 0) grey[i + width - 1] += (error * 3) / 16;
        grey[i + width] += (error * 5) / 16;
        if (x + 1 < width) grey[i + width + 1] += error / 16;
      }
    }
  }
  for (let i = 0; i < grey.length; i++) {
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = grey[i];
    data[i * 4 + 3] = 255;
  }
}
