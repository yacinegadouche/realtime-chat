import { S3Client } from '@aws-sdk/client-s3';
import { S3UploadPresigner } from './s3-upload-presigner';

describe('S3UploadPresigner', () => {
  it('signs a POST limited to the key, the type and 5 MB', async () => {
    const presigner = new S3UploadPresigner(
      new S3Client({
        region: 'us-east-2',
        credentials: { accessKeyId: 'AKIDEXAMPLE', secretAccessKey: 'secret' },
      }),
      'media-bucket',
    );

    const { url, fields } = await presigner.presign('media/sarah/photo.jpg', 'image/jpeg');
    const policy = JSON.parse(Buffer.from(fields.Policy ?? '', 'base64').toString()) as {
      conditions: unknown[];
    };

    expect(url).toContain('media-bucket');
    expect(fields).toMatchObject({ key: 'media/sarah/photo.jpg', 'Content-Type': 'image/jpeg' });
    expect(policy.conditions).toContainEqual(['content-length-range', 1, 5 * 1024 * 1024]);
    expect(policy.conditions).toContainEqual(['eq', '$Content-Type', 'image/jpeg']);
  });
});
