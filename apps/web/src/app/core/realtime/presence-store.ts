import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { onlineUsersSchema } from '@realtime-chat/shared';
import { firstValueFrom } from 'rxjs';
import { injectApiUrl } from '../api/api-url';
import { AuthStore } from '../auth/auth-store';
import { RealtimeClient } from './realtime-client';

/**
 * Who is online. Loads a snapshot each time the realtime connection opens, which also
 * catches up on events missed while disconnected, then applies presence events live.
 */
@Injectable({ providedIn: 'root' })
export class PresenceStore {
  private readonly http = inject(HttpClient);
  private readonly url = injectApiUrl();
  private readonly onlineUserIds = signal<ReadonlySet<string>>(new Set());

  readonly online = this.onlineUserIds.asReadonly();

  constructor() {
    const realtime = inject(RealtimeClient);
    const auth = inject(AuthStore);

    realtime.opened.pipe(takeUntilDestroyed()).subscribe(() => {
      void this.refresh();
    });
    // Presence is the only event type so far: filter by `type` once there are others.
    realtime.events.pipe(takeUntilDestroyed()).subscribe(({ userId, online }) => {
      this.onlineUserIds.update((current) => {
        const next = new Set(current);
        if (online) {
          next.add(userId);
        } else {
          next.delete(userId);
        }
        return next;
      });
    });
    effect(() => {
      if (!auth.isSignedIn()) {
        this.onlineUserIds.set(new Set());
      }
    });
  }

  isOnline(userId: string): boolean {
    return this.onlineUserIds().has(userId);
  }

  private async refresh(): Promise<void> {
    try {
      const body = await firstValueFrom(this.http.get<unknown>(this.url('presence')));
      this.onlineUserIds.set(new Set(onlineUsersSchema.parse(body).userIds));
    } catch (error) {
      console.error('Could not load who is online', error);
    }
  }
}
