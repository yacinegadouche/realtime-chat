import { handler } from './health';

describe('health handler', () => {
  it('responds 200 with an ok status', async () => {
    const response = await handler();

    expect(response).toEqual({
      statusCode: 200,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'ok' }),
    });
  });
});
