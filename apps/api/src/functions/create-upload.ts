import { S3Client } from '@aws-sdk/client-s3';
import { requiredEnv } from '../config';
import { createUpload } from '../uploads/create-upload';
import { S3UploadPresigner } from '../uploads/s3-upload-presigner';

export const handler = createUpload({
  presigner: new S3UploadPresigner(new S3Client(), requiredEnv('MEDIA_BUCKET')),
  newId: () => crypto.randomUUID(),
});
