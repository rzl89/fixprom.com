import { AI_MODEL_UPLOAD_RULES } from '@/lib/flowstoryboard/product-ad-models.mjs';

/**
 * Compress an uploaded image File into a bounded JPEG/PNG data URL in the browser.
 */
export async function compressImageToDataUrl(file: File, maxDim = 896, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => resolve(String(reader.result || ''));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export interface PortraitUploadResult {
  dataUrl: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  originalSizeBytes: number;
  ratioWarning?: string;
}

/**
 * Validate and optimize a gallery model portrait photo against Option 1A upload rules:
 * - Format: JPG, PNG, or WEBP
 * - Max file size: 2 MB
 * - Min dimensions: 400x400 px
 * - Auto-compressed to max 768 px JPEG (~88% quality) for fast cloud sync & AI Image Edit lock.
 */
export async function validateAndCompressGalleryPortrait(file: File): Promise<PortraitUploadResult> {
  if (!AI_MODEL_UPLOAD_RULES.allowedMimeTypes.includes(file.type)) {
    throw new Error('Format file harus JPG, PNG, atau WEBP.');
  }
  if (file.size > AI_MODEL_UPLOAD_RULES.maxFileBytes) {
    const mb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(`Ukuran file (${mb} MB) melebihi batas maksimal 2 MB.`);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto model.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('File gambar tidak valid atau rusak.'));
      img.onload = () => {
        const origW = img.naturalWidth || img.width || 0;
        const origH = img.naturalHeight || img.height || 0;
        if (origW < AI_MODEL_UPLOAD_RULES.minWidth || origH < AI_MODEL_UPLOAD_RULES.minHeight) {
          reject(
            new Error(
              `Dimensi gambar terlalu kecil (${origW}×${origH} px). Minimal ${AI_MODEL_UPLOAD_RULES.minWidth}×${AI_MODEL_UPLOAD_RULES.minHeight} px agar detail wajah tajam.`
            )
          );
          return;
        }

        const scale = Math.min(1, AI_MODEL_UPLOAD_RULES.maxOutputDim / Math.max(origW, origH));
        const w = Math.max(1, Math.round(origW * scale));
        const h = Math.max(1, Math.round(origH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas browser tidak tersedia untuk memproses gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', AI_MODEL_UPLOAD_RULES.outputQuality);
        const ratioWarning =
          origW > origH * 1.25
            ? 'Foto berorientasi landscape; rasio portrait 3:4 atau 1:1 disarankan agar crop wajah lebih optimal.'
            : undefined;

        resolve({
          dataUrl,
          width: w,
          height: h,
          originalWidth: origW,
          originalHeight: origH,
          originalSizeBytes: file.size,
          ratioWarning,
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Downscale a base64 image data URL in-browser so QA/API payloads stay compact.
 */
export async function compressDataUrlForMaxDim(dataUrl: string, maxDim = 1024, quality = 0.88): Promise<string> {
  if (!dataUrl || typeof window === 'undefined') return dataUrl;
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = dataUrl;
  });
}
