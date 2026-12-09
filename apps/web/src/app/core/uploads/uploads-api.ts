import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type ImageContentType, uploadSlotSchema } from '@realtime-chat/shared';
import { firstValueFrom } from 'rxjs';
import { injectApiUrl } from '../api/api-url';

/** Uploads photos straight to S3, through a slot signed by POST /uploads. */
@Injectable({ providedIn: 'root' })
export class UploadsApi {
  private readonly http = inject(HttpClient);
  private readonly url = injectApiUrl();

  /** Uploads the photo and returns its key, to attach to a message. */
  async upload(blob: Blob, contentType: ImageContentType): Promise<string> {
    const body = await firstValueFrom(
      this.http.post<unknown>(this.url('uploads'), { contentType }),
    );
    const slot = uploadSlotSchema.parse(body);
    const form = new FormData();
    for (const [name, value] of Object.entries(slot.fields)) {
      form.append(name, value);
    }
    // S3 requires the file to be the last field of the form.
    form.append('file', blob);
    await firstValueFrom(this.http.post(slot.url, form));
    return slot.key;
  }
}
