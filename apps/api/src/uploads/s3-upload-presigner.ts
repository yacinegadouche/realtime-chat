import type { S3Client } from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { type ImageContentType, MAX_IMAGE_BYTES } from '@realtime-chat/shared';
import type { PresignedPost, UploadPresigner } from './presigner';

/** The browser has this long to start its upload once it receives the form fields. */
const UPLOAD_WINDOW_SECONDS = 60;

/**
 * Presigned POST rather than presigned PUT: its policy lets S3 itself reject a file that is
 * too large or of another type, whatever the browser sends.
 */
export class S3UploadPresigner implements UploadPresigner {
  constructor(
    private readonly client: S3Client,
    private readonly bucket: string,
  ) {}

  presign(key: string, contentType: ImageContentType): Promise<PresignedPost> {
    return createPresignedPost(this.client, {
      Bucket: this.bucket,
      Key: key,
      Fields: { 'Content-Type': contentType },
      Conditions: [
        ['content-length-range', 1, MAX_IMAGE_BYTES],
        ['eq', '$Content-Type', contentType],
      ],
      Expires: UPLOAD_WINDOW_SECONDS,
    });
  }
}
