import { MEDIA_KEY_PATTERN, mediaKey, uploadRequestSchema } from './upload';

const id = '0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01';

describe('mediaKey', () => {
  it.each([
    ['image/jpeg', 'jpg'],
    ['image/png', 'png'],
    ['image/webp', 'webp'],
    ['image/gif', 'gif'],
  ] as const)('stores %s photos with the %s extension', (contentType, extension) => {
    const key = mediaKey('sarah', id, contentType);

    expect(key).toBe(`media/sarah/${id}.${extension}`);
    expect(MEDIA_KEY_PATTERN.test(key)).toBe(true);
  });
});

describe('uploadRequestSchema', () => {
  it('only accepts image types', () => {
    expect(uploadRequestSchema.safeParse({ contentType: 'image/png' }).success).toBe(true);
    expect(uploadRequestSchema.safeParse({ contentType: 'text/html' }).success).toBe(false);
  });
});
