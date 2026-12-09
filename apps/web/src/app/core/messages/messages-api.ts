import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  type Message,
  type MessageHistory,
  type SendMessageInput,
  messageHistorySchema,
  messageSchema,
} from '@realtime-chat/shared';
import { firstValueFrom } from 'rxjs';
import { injectApiUrl } from '../api/api-url';

/** Client for the /dm endpoints. Every response is validated against the shared schemas. */
@Injectable({ providedIn: 'root' })
export class MessagesApi {
  private readonly http = inject(HttpClient);
  private readonly url = injectApiUrl();

  /** The latest messages with another user, oldest first, and when they last read them. */
  async history(userId: string): Promise<MessageHistory> {
    const body = await firstValueFrom(this.http.get<unknown>(this.url(this.path(userId))));
    return messageHistorySchema.parse(body);
  }

  async send(userId: string, input: SendMessageInput): Promise<Message> {
    const body = await firstValueFrom(this.http.post<unknown>(this.url(this.path(userId)), input));
    return messageSchema.parse(body);
  }

  private path(userId: string): string {
    return `dm/${encodeURIComponent(userId)}/messages`;
  }
}
