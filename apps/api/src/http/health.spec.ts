import { health } from './health';

describe('health', () => {
  it('responds 200 with an ok status', async () => {
    expect(await health()).toEqual({
      statusCode: 200,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'ok' }),
    });
  });
});
