import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../firebase';

const MAX_DIMENSION_PX = 1200;
const MAX_BASE64_CHARS = 500_000;

export interface UploadedCityUpdateMedia {
  imageUrl: string;
  imageBase64: string;
  usedFallback: boolean;
}

export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith('image/')) {
    return 'Please select a valid image file (JPEG, PNG, WebP, etc.).';
  }
  return null;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function drawResizedCanvas(
  img: HTMLImageElement,
  maxDim: number
): HTMLCanvasElement {
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to compress image.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

function canvasToRawBase64UnderLimit(img: HTMLImageElement): string {
  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: 1200, quality: 0.78 },
    { maxDim: 1000, quality: 0.65 },
    { maxDim: 800, quality: 0.55 },
    { maxDim: 640, quality: 0.45 },
  ];

  for (const { maxDim, quality } of attempts) {
    const canvas = drawResizedCanvas(img, maxDim);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const rawBase64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    if (rawBase64.length <= MAX_BASE64_CHARS) {
      return rawBase64;
    }
  }

  throw new Error(
    'Image is too large even after compression. Please choose a smaller image.'
  );
}

/**
 * Compresses the image client-side (max 1200px JPEG) and uploads to Firebase Storage
 * under `city_updates/${Date.now()}_${file.name}`. Falls back to compressed JPEG Base64
 * (< 500,000 chars) if Storage upload fails.
 */
export async function uploadCityUpdatePhoto(
  file: File
): Promise<UploadedCityUpdateMedia> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const img = await loadImageFromFile(file);
  const canvas = drawResizedCanvas(img, MAX_DIMENSION_PX);
  const compressedBlob = await canvasToBlob(canvas, 0.82);

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `city_updates/${Date.now()}_${safeName}`;

  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, compressedBlob, { contentType: 'image/jpeg' });
    const downloadUrl = await getDownloadURL(storageRef);
    return {
      imageUrl: downloadUrl,
      imageBase64: '',
      usedFallback: false,
    };
  } catch (storageErr) {
    console.warn(
      '[NagarSetu] Firebase Storage upload failed, falling back to compressed Base64:',
      storageErr
    );
    const rawBase64 = canvasToRawBase64UnderLimit(img);
    return {
      imageUrl: '',
      imageBase64: rawBase64,
      usedFallback: true,
    };
  }
}
