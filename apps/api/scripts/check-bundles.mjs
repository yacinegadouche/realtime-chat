// Loads every built Lambda bundle, as the Lambda runtime does on a cold start, so a bundle
// that crashes when loaded fails the build instead of every request in production.
import { readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Placeholder settings: loading a bundle only creates clients, it calls no AWS service.
Object.assign(process.env, {
  AWS_REGION: 'us-east-2',
  TABLE_NAME: 'check',
  MEDIA_BUCKET: 'check',
  WEBSOCKET_ENDPOINT: 'https://example.com/live',
  USER_POOL_ID: 'us-east-2_check',
  USER_POOL_CLIENT_ID: 'check',
});

const dist = new URL('../dist/', import.meta.url);
const functions = (await readdir(dist, { withFileTypes: true })).filter((entry) =>
  entry.isDirectory(),
);
let failed = false;
for (const { name } of functions) {
  try {
    const bundle = await import(pathToFileURL(`${dist.pathname}${name}/index.mjs`).href);
    if (typeof bundle.handler !== 'function') {
      throw new Error('no handler export');
    }
    console.log(`ok    ${name}`);
  } catch (error) {
    failed = true;
    console.error(`FAIL  ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
process.exitCode = failed ? 1 : 0;
