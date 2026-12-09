import type { ImageContentType } from '@realtime-chat/shared';

export interface PresignedPost {
  url: string;
  fields: Record<string, string>;
}

/** Signs a one-time S3 upload of one photo, with its key, type and maximum size. */
export interface UploadPresigner {
  presign(key: string, contentType: ImageContentType): Promise<PresignedPost>;
}
