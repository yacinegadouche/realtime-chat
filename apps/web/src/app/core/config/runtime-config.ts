import { InjectionToken } from '@angular/core';
import * as z from 'zod/mini';

const nonEmpty = z.string().check(z.minLength(1));

export const runtimeConfigSchema = z.object({
  region: nonEmpty,
  userPoolId: nonEmpty,
  userPoolClientId: nonEmpty,
  apiUrl: z.url(),
  websocketUrl: z.url(),
  mediaUrl: z.url(),
});

/** Environment settings read at startup from /config.json, written by the deploy pipeline. */
export type RuntimeConfig = z.infer<typeof runtimeConfigSchema>;

export const RUNTIME_CONFIG = new InjectionToken<RuntimeConfig>('RUNTIME_CONFIG');

export async function loadRuntimeConfig(
  fetchConfig: typeof fetch = fetch,
  url = '/config.json',
): Promise<RuntimeConfig> {
  const response = await fetchConfig(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Could not load ${url}: HTTP ${String(response.status)}`);
  }
  return runtimeConfigSchema.parse(await response.json());
}
