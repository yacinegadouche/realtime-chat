import type { RuntimeConfig } from '../runtime-config';

/** Runtime config used by tests: fake endpoints, never contacted. */
export const TEST_RUNTIME_CONFIG: RuntimeConfig = {
  region: 'us-east-2',
  userPoolId: 'us-east-2_test',
  userPoolClientId: 'test-client',
  apiUrl: 'https://api.example.com/',
  websocketUrl: 'wss://realtime.example.com/live',
  mediaUrl: 'https://cdn.example.com/',
};
