import { type UploadSlot, mediaKey, uploadRequestSchema } from '@realtime-chat/shared';
import { type AuthenticatedEvent, callerOf } from '../http/auth';
import { parseBody } from '../http/request';
import { type HttpResponse, json, withErrorHandling } from '../http/responses';
import type { UploadPresigner } from './presigner';

interface Dependencies {
  presigner: UploadPresigner;
  newId: () => string;
}

/**
 * POST /uploads: lets the caller upload one photo straight to S3. The function never sees the
 * file: it only signs an upload into the caller's own folder.
 */
export function createUpload({ presigner, newId }: Dependencies) {
  return withErrorHandling(async (event: AuthenticatedEvent): Promise<HttpResponse> => {
    const { userId } = callerOf(event);
    const { contentType } = parseBody(event, uploadRequestSchema);
    const key = mediaKey(userId, newId(), contentType);
    const slot: UploadSlot = { ...(await presigner.presign(key, contentType)), key };
    return json(201, slot);
  });
}
