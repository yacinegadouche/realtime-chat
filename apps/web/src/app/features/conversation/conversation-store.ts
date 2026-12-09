import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type Message, directConversationId } from '@realtime-chat/shared';
import { AuthStore } from '../../core/auth/auth-store';
import { MessagesApi } from '../../core/messages/messages-api';
import { RealtimeClient } from '../../core/realtime/realtime-client';
import type { PreparedPhoto } from '../../core/uploads/image-processor';
import { UploadsApi } from '../../core/uploads/uploads-api';

export type DeliveryStatus = 'sending' | 'sent' | 'failed';

export interface ConversationMessage extends Message {
  status: DeliveryStatus;
  /** The photo as picked on this device, shown while it uploads and kept to avoid a flash. */
  localImageUrl?: string;
}

/**
 * State of one open conversation: its history, live messages and the user's own messages,
 * shown immediately (optimistic UI) and then confirmed or marked as failed.
 * Messages are identified by `clientId`, which stays the same from sending to confirmed.
 */
@Injectable()
export class ConversationStore {
  private readonly api = inject(MessagesApi);
  private readonly uploads = inject(UploadsApi);
  /** Photos picked here and not yet attached to a stored message, kept for a retry. */
  private readonly pendingPhotos = new Map<string, PreparedPhoto>();
  private readonly auth = inject(AuthStore);

  private readonly peerId = signal<string | null>(null);
  private readonly items = signal<ConversationMessage[]>([]);
  private readonly loadState = signal<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  private readonly peerLastReadAt = signal<string | null>(null);

  readonly messages = this.items.asReadonly();
  readonly status = this.loadState.asReadonly();
  /** When the other person last read the conversation, for read receipts. */
  readonly peerReadAt = this.peerLastReadAt.asReadonly();

  private readonly conversationId = computed(() => {
    const me = this.auth.user()?.userId;
    const peer = this.peerId();
    return me && peer ? directConversationId(me, peer) : null;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const { localImageUrl } of this.items()) {
        if (localImageUrl) {
          URL.revokeObjectURL(localImageUrl);
        }
      }
    });
    const realtime = inject(RealtimeClient);
    realtime
      .on('message')
      .pipe(takeUntilDestroyed())
      .subscribe(({ message }) => {
        if (message.conversationId === this.conversationId()) {
          this.upsert(message);
        }
      });
    realtime
      .on('read')
      .pipe(takeUntilDestroyed())
      .subscribe(({ conversationId, userId, readAt }) => {
        if (conversationId === this.conversationId() && userId === this.peerId()) {
          this.peerLastReadAt.set(readAt);
        }
      });
    // Messages may have been missed while disconnected: reload the history on reconnection.
    realtime.opened.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.peerId()) {
        void this.load();
      }
    });
  }

  open(peerId: string): void {
    this.peerId.set(peerId);
    this.items.set([]);
    this.peerLastReadAt.set(null);
    void this.load();
  }

  async load(): Promise<void> {
    const peer = this.peerId();
    if (!peer) {
      return;
    }
    if (this.loadState() !== 'loaded') {
      this.loadState.set('loading');
    }
    try {
      const { messages: history, peerLastReadAt } = await this.api.history(peer);
      this.peerLastReadAt.set(peerLastReadAt);
      const confirmed = history.map((message) => ({ ...message, status: 'sent' as const }));
      const known = new Set(confirmed.map(({ clientId }) => clientId));
      // Keep messages the history does not have yet: pending, failed or just received.
      const extra = this.items().filter(({ clientId }) => !known.has(clientId));
      this.items.set([...confirmed, ...extra]);
      this.loadState.set('loaded');
    } catch {
      if (this.loadState() !== 'loaded') {
        this.loadState.set('error');
      }
    }
  }

  async send(text: string): Promise<void> {
    await this.add(text, null);
  }

  /** Shows the photo right away, then uploads it and sends it, with an optional caption. */
  async sendPhoto(photo: PreparedPhoto, caption: string): Promise<void> {
    await this.add(caption, photo);
  }

  private async add(text: string, photo: PreparedPhoto | null): Promise<void> {
    const peer = this.peerId();
    const me = this.auth.user()?.userId;
    const conversationId = this.conversationId();
    if (!peer || !me || !conversationId) {
      return;
    }
    const clientId = crypto.randomUUID();
    const pending: ConversationMessage = {
      messageId: clientId,
      conversationId,
      senderId: me,
      text,
      sentAt: new Date().toISOString(),
      clientId,
      status: 'sending',
    };
    if (photo) {
      // The key is known once uploaded; the size lays the photo out right away.
      pending.image = { key: '', width: photo.width, height: photo.height };
      pending.localImageUrl = URL.createObjectURL(photo.blob);
      this.pendingPhotos.set(clientId, photo);
    }
    this.items.update((items) => [...items, pending]);
    await this.deliver(peer, pending);
  }

  async retry(clientId: string): Promise<void> {
    const peer = this.peerId();
    const failed = this.items().find((message) => message.clientId === clientId);
    if (!peer || failed?.status !== 'failed') {
      return;
    }
    this.setStatus(clientId, 'sending');
    await this.deliver(peer, failed);
  }

  private async deliver(peer: string, message: ConversationMessage): Promise<void> {
    try {
      // Text-only messages go out at once, without waiting on anything.
      const image = this.pendingPhotos.has(message.clientId)
        ? await this.uploadPhoto(message)
        : message.image;
      this.upsert(
        await this.api.send(peer, {
          text: message.text,
          clientId: message.clientId,
          ...(image && { image }),
        }),
      );
      this.pendingPhotos.delete(message.clientId);
    } catch {
      this.setStatus(message.clientId, 'failed');
    }
  }

  /** Uploads the message's photo unless a previous attempt already did. */
  private async uploadPhoto(message: ConversationMessage) {
    const current = this.items().find(({ clientId }) => clientId === message.clientId);
    const photo = this.pendingPhotos.get(message.clientId);
    if (!current?.image || current.image.key || !photo) {
      return current?.image;
    }
    const image = {
      ...current.image,
      key: await this.uploads.upload(photo.blob, photo.contentType),
    };
    this.items.update((items) =>
      items.map((item) => (item.clientId === message.clientId ? { ...item, image } : item)),
    );
    return image;
  }

  /** Adds a confirmed message, or replaces its optimistic copy. */
  private upsert(message: Message): void {
    this.items.update((items) => {
      const index = items.findIndex(({ clientId }) => clientId === message.clientId);
      if (index < 0) {
        return [...items, { ...message, status: 'sent' }];
      }
      return items.map((item, position) =>
        position === index
          ? { ...message, status: 'sent', localImageUrl: item.localImageUrl }
          : item,
      );
    });
  }

  private setStatus(clientId: string, status: DeliveryStatus): void {
    this.items.update((items) =>
      items.map((item) => (item.clientId === clientId ? { ...item, status } : item)),
    );
  }
}
