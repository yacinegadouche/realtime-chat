import * as z from 'zod/mini';

/** Photos are resized in the browser before upload; this is the hard limit S3 enforces. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION = 10_000;

export const IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;

/** Uploaded photos live under `media/<userId>/<uuid>.<extension>`. */
export const MEDIA_KEY_PATTERN = /^media\/[^/]+\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/;

/** Body of POST /uploads: what kind of photo the browser is about to upload. */
export const uploadRequestSchema = z.object({
  contentType: z.enum(IMAGE_CONTENT_TYPES),
});

/**
 * Response of POST /uploads: a short-lived presigned POST. The browser sends the photo
 * straight to S3 with these form fields; S3 itself checks the size, type and key.
 */
export const uploadSlotSchema = z.object({
  url: z.url(),
  fields: z.record(z.string(), z.string()),
  key: z.string().check(z.regex(MEDIA_KEY_PATTERN)),
});

export type ImageContentType = (typeof IMAGE_CONTENT_TYPES)[number];
export type UploadRequest = z.infer<typeof uploadRequestSchema>;
export type UploadSlot = z.infer<typeof uploadSlotSchema>;

/** The key a user's next photo is stored under. */
export function mediaKey(userId: string, id: string, contentType: ImageContentType): string {
  const extension = contentType === 'image/jpeg' ? 'jpg' : contentType.slice('image/'.length);
  return `media/${userId}/${id}.${extension}`;
}
