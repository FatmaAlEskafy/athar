/**
 * Shrinks a phone photo in the browser before it is uploaded.
 *
 * A photo straight off a modern phone is 3 to 8 MB, and the API refuses anything over 5 MB, so
 * the reporter would otherwise have to go and resize it themselves. This draws the picture onto
 * a canvas with its long side at `maxDimension`, then lowers the JPEG quality until the result
 * fits `maxBytes`. It returns the original file when the browser cannot decode it or when the
 * original is already small enough.
 */
export async function compressImage(
  file: File,
  maxBytes = 900 * 1024,
  maxDimension = 1600
): Promise<File> {
  if (!file.type.startsWith('image/') || typeof createImageBitmap !== 'function') {
    return file;
  }

  let bitmap: ImageBitmap;

  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }

  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');

  if (!context) {
    return file;
  }

  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let quality = 0.85;
  let blob = await toBlob(canvas, quality);

  while (blob && blob.size > maxBytes && quality > 0.4) {
    quality -= 0.1;
    blob = await toBlob(canvas, quality);
  }

  if (!blob || (blob.size >= file.size && file.size <= maxBytes)) {
    return file;
  }

  return new File([blob], jpegName(file.name), { type: 'image/jpeg', lastModified: Date.now() });
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

function jpegName(name: string): string {
  const dot = name.lastIndexOf('.');
  return `${dot > 0 ? name.slice(0, dot) : name}.jpg`;
}
