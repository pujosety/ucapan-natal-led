/**
 * Compress and square/portrait crop an uploaded image in the browser before sending.
 * Avoids native server image dependencies while keeping uploads fast on mobile networks.
 */
export async function processGuestPhoto(
  file: File,
  options: { zoom?: number; offsetX?: number; offsetY?: number; maxSize?: number } = {}
): Promise<{ blob: Blob; previewUrl: string }> {
  const { zoom = 1, offsetX = 0, offsetY = 0, maxSize = 1080 } = options;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Gambar tidak dapat diproses.'));
    el.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = maxSize;
  canvas.height = maxSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  // Cover-fit square crop with user zoom & pan offsets (-0.5..0.5)
  const baseScale = Math.max(maxSize / img.width, maxSize / img.height);
  const finalScale = baseScale * Math.max(1, zoom);
  const drawW = img.width * finalScale;
  const drawH = img.height * finalScale;

  const maxShiftX = Math.max(0, (drawW - maxSize) / 2);
  const maxShiftY = Math.max(0, (drawH - maxSize) / 2);
  const dx = (maxSize - drawW) / 2 + offsetX * maxShiftX * 2;
  const dy = (maxSize - drawH) / 2 + offsetY * maxShiftY * 2;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, maxSize, maxSize);
  ctx.drawImage(img, dx, dy, drawW, drawH);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Gagal mengompresi foto.'));
      },
      'image/jpeg',
      0.86
    );
  });

  return { blob, previewUrl: URL.createObjectURL(blob) };
}
