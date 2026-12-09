import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type ConversationSummary, conversationListSchema } from '@realtime-chat/shared';
import { firstValueFrom } from 'rxjs';
import { injectApiUrl } from '../api/api-url';

/** Client for the conversation list endpoints. */
@Injectable({ providedIn: 'root' })
export class ConversationsApi {
  private readonly http = inject(HttpClient);
  private readonly url = injectApiUrl();

  /** The signed-in user's conversations, most recent first. */
  async list(): Promise<ConversationSummary[]> {
    const body = await firstValueFrom(this.http.get<unknown>(this.url('conversations')));
    return conversationListSchema.parse(body).conversations;
  }

  async markRead(userId: string): Promise<void> {
    await firstValueFrom(this.http.post(this.url(`dm/${encodeURIComponent(userId)}/read`), null));
  }
}
