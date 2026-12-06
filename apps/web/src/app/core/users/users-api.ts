import { HttpClient, httpResource } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type UserProfile, userProfileSchema } from '@realtime-chat/shared';
import { firstValueFrom } from 'rxjs';
import * as z from 'zod/mini';
import { injectApiUrl } from '../api/api-url';

const directorySchema = z.array(userProfileSchema);

/** Client for the /users endpoints. Every response is validated against the shared schemas. */
@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly url = injectApiUrl();

  /** Creates the caller's profile if needed. Safe to call after every sign-in. */
  async registerProfile(): Promise<UserProfile> {
    const body = await firstValueFrom(this.http.put<unknown>(this.url('users/me'), null));
    return userProfileSchema.parse(body);
  }

  /** Signal-based list of every user, loaded as soon as it is read. */
  directory() {
    return httpResource(() => this.url('users'), { parse: (body) => directorySchema.parse(body) });
  }
}
