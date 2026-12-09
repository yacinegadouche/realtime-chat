import { loadRuntimeConfig } from './runtime-config';

const validConfig = {
  region: 'us-east-2',
  userPoolId: 'us-east-2_abc123',
  userPoolClientId: 'client123',
  apiUrl: 'https://api.example.com/',
  websocketUrl: 'wss://realtime.example.com/live',
  mediaUrl: 'https://cdn.example.com/',
};

function fakeFetch(status: number, body: unknown): typeof fetch {
  return () => Promise.resolve(new Response(JSON.stringify(body), { status }));
}

describe('loadRuntimeConfig', () => {
  it('returns a valid configuration', async () => {
    await expect(loadRuntimeConfig(fakeFetch(200, validConfig))).resolves.toEqual(validConfig);
  });

  it('fails when the file cannot be loaded', async () => {
    await expect(loadRuntimeConfig(fakeFetch(404, {}))).rejects.toThrow(
      'Could not load /config.json: HTTP 404',
    );
  });

  it('fails when a setting is missing', async () => {
    const incomplete = { region: validConfig.region, userPoolId: validConfig.userPoolId };

    await expect(loadRuntimeConfig(fakeFetch(200, incomplete))).rejects.toThrow();
  });
});
