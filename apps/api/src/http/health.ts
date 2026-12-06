import { type HttpResponse, json } from './responses';

/** GET /health: public liveness check. */
export const health = (): Promise<HttpResponse> => Promise.resolve(json(200, { status: 'ok' }));
