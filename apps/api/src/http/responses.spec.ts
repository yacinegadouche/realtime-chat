import { HttpError, json, withErrorHandling } from './responses';

describe('withErrorHandling', () => {
  it('returns the response of a successful handler', async () => {
    const handler = withErrorHandling(() => Promise.resolve(json(200, { ok: true })));

    expect(await handler({})).toEqual(json(200, { ok: true }));
  });

  it('keeps the status and message of an expected error', async () => {
    const handler = withErrorHandling(() => Promise.reject(new HttpError(404, 'Not found.')));

    expect(await handler({})).toEqual(json(404, { message: 'Not found.' }));
  });

  it('hides unexpected errors behind a generic 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const handler = withErrorHandling(() => Promise.reject(new Error('table is on fire')));

    expect(await handler({})).toEqual(json(500, { message: 'Internal server error.' }));
  });
});
