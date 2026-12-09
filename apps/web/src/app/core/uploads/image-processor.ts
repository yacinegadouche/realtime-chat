import { InjectionToken } from '@angular/core';
import { type ImageContentType, MAX_IMAGE_BYTES } from '@realtime-chat/shared';

/** Longest side of a photo once resized: plenty for a chat, far lighter than a camera photo. */
export const MAX_PHOTO_SIDE = 1600;

export interface PreparedPhoto {
  blob: Blob;
  contentType: ImageContentType;
  width: number;
  height: number;
}

export class PhotoError extends Error {
  override readonly name = 'PhotoError';
}

/** The largest size within `max` on both sides, keeping the proportions. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Prepares a picked photo for upload: resized and re-encoded as JPEG, which also drops its
 * metadata, such as where it was taken. GIFs are kept as they are, so they stay animated.
 * Replaced in tests, since jsdom has no canvas.
 */
export const IMAGE_PROCESSOR = new InjectionToken<(file: File) => Promise<PreparedPhoto>>(
  'IMAGE_PROCESSOR',
  { providedIn: 'root', factory: () => preparePhoto },
);

async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (!file.type.startsWith('image/')) {
    throw new PhotoError('Choose a photo: JPEG, PNG, WebP or GIF.');
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new PhotoError('This photo could not be opened.');
  });
  try {
    if (file.type === 'image/gif') {
      return checkSize({
        blob: file,
        contentType: 'image/gif',
        width: bitmap.width,
        height: bitmap.height,
      });
    }
    const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_PHOTO_SIDE);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new PhotoError('This photo could not be opened.');
    }
    // JPEG has no transparency: transparent areas become white instead of black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', 0.85);
    });
    if (!blob) {
      throw new PhotoError('This photo could not be opened.');
    }
    return checkSize({ blob, contentType: 'image/jpeg', width, height });
  } finally {
    bitmap.close();
  }
}

function checkSize(photo: PreparedPhoto): PreparedPhoto {
  if (photo.blob.size > MAX_IMAGE_BYTES) {
    throw new PhotoError('This photo is too large. The limit is 5 MB.');
  }
  return photo;
}
