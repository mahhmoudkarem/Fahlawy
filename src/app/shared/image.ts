/** Downscale a photo on the phone before upload: faster + cheaper + fits localStorage. */
export async function toJpeg(file: Blob, max = 1024, quality = 0.82): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}

export async function shrinkDataUrl(dataUrl: string, max = 320): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  return toJpeg(blob, max, 0.7);
}
