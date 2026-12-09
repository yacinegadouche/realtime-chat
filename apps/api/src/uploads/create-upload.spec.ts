import type { UploadSlot } from '@realtime-chat/shared';
import { authenticatedEvent } from '../testing/events';
import { createUpload } from './create-upload';

const ID = '0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01';

describe('createUpload', () => {
  const presigned: { key: string; contentType: string }[] = [];
  const handler = createUpload({
    presigner: {
      presign: (key, contentType) => {
        presigned.push({ key, contentType });
        return Promise.resolve({ url: 'https://bucket.s3.amazonaws.com/', fields: { key } });
      },
    },
    newId: () => ID,
  });

  function request(body: unknown) {
    return handler(
      authenticatedEvent({ sub: 'sarah', username: 'sarah' }, { body: JSON.stringify(body) }),
    );
  }

  it("signs an upload into the caller's own folder", async () => {
    const response = await request({ contentType: 'image/jpeg' });

    expect(response.statusCode).toBe(201);
    expect(JSON.parse(response.body ?? '') as UploadSlot).toEqual({
      url: 'https://bucket.s3.amazonaws.com/',
      fields: { key: `media/sarah/${ID}.jpg` },
      key: `media/sarah/${ID}.jpg`,
    });
    expect(presigned).toContainEqual({ key: `media/sarah/${ID}.jpg`, contentType: 'image/jpeg' });
  });

  it('refuses anything but a photo', async () => {
    const response = await request({ contentType: 'text/html' });

    expect(response.statusCode).toBe(400);
  });
});
