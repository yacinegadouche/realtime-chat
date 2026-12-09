import { DOCUMENT, DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  type ConversationSummary,
  type Message,
  directConversationPeer,
} from '@realtime-chat/shared';
import { AuthStore } from '../auth/auth-store';
import { RealtimeClient } from '../realtime/realtime-client';
import { ConversationsApi } from './conversations-api';

/**
 * The signed-in user's conversation list. Loaded when the realtime connection opens, then
 * kept up to date by message events: the conversation moves to the top, and its unread count
 * grows unless it is open in a tab the user is looking at.
 */
@Injectable({ providedIn: 'root' })
export class InboxStore {
  private readonly api = inject(ConversationsApi);
  private readonly auth = inject(AuthStore);
  private readonly document = inject(DOCUMENT);

  private readonly items = signal<ConversationSummary[]>([]);
  private readonly loadState = signal<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  private readonly openPeerId = signal<string | null>(null);

  readonly conversations = this.items.asReadonly();
  readonly status = this.loadState.asReadonly();
  readonly totalUnread = computed(() =>
    this.items().reduce((total, { unreadCount }) => total + unreadCount, 0),
  );

  constructor() {
    const realtime = inject(RealtimeClient);
    realtime.opened.pipe(takeUntilDestroyed()).subscribe(() => {
      void this.load();
    });
    realtime
      .on('message')
      .pipe(takeUntilDestroyed())
      .subscribe(({ message }) => {
        this.apply(message);
      });
    // Read in another tab or on another device: clear the badge here too.
    realtime
      .on('read')
      .pipe(takeUntilDestroyed())
      .subscribe(({ conversationId, userId }) => {
        if (userId === this.auth.user()?.userId) {
          this.items.update((items) =>
            items.map((item) =>
              item.conversationId === conversationId ? { ...item, unreadCount: 0 } : item,
            ),
          );
        }
      });
    // Back on a tab where a conversation is open: what arrived meanwhile is now seen.
    const onVisibilityChange = () => {
      const peerId = this.openPeerId();
      if (peerId && this.isVisible()) {
        this.markRead(peerId);
      }
    };
    this.document.addEventListener('visibilitychange', onVisibilityChange);
    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('visibilitychange', onVisibilityChange);
    });
    effect(() => {
      if (!this.auth.isSignedIn()) {
        this.items.set([]);
        this.loadState.set('idle');
      }
    });
  }

  async load(): Promise<void> {
    if (this.loadState() !== 'loaded') {
      this.loadState.set('loading');
    }
    try {
      this.items.set(await this.api.list());
      this.loadState.set('loaded');
    } catch {
      if (this.loadState() !== 'loaded') {
        this.loadState.set('error');
      }
    }
  }

  /** The conversation with this person is open: everything in it counts as read once seen. */
  open(peerId: string): void {
    this.openPeerId.set(peerId);
    if (this.isVisible()) {
      this.markRead(peerId);
    }
  }

  close(peerId: string): void {
    if (this.openPeerId() === peerId) {
      this.openPeerId.set(null);
    }
  }

  private apply(message: Message): void {
    const me = this.auth.user()?.userId;
    if (!me) {
      return;
    }
    const peerId = directConversationPeer(message.conversationId, me);
    const existing = this.items().find((conversation) => conversation.peerId === peerId);
    if (!existing) {
      // A new conversation: the server has its summary, with the other person's name.
      void this.load();
      return;
    }
    const fromPeer = message.senderId !== me;
    // Open in a background tab is not seen: it stays unread, without a read receipt.
    const isOpen = this.openPeerId() === peerId && this.isVisible();
    const updated: ConversationSummary = {
      ...existing,
      lastMessage: {
        text: message.text,
        senderId: message.senderId,
        sentAt: message.sentAt,
        ...(message.image && { hasImage: true }),
      },
      unreadCount: fromPeer && !isOpen ? existing.unreadCount + 1 : existing.unreadCount,
    };
    this.items.update((items) => [updated, ...items.filter((item) => item !== existing)]);
    if (fromPeer && isOpen) {
      // Seen as it arrives: the server counted it as unread, so reset its count too.
      this.markRead(peerId);
    }
  }

  private isVisible(): boolean {
    return this.document.visibilityState === 'visible';
  }

  private markRead(peerId: string): void {
    this.items.update((items) =>
      items.map((item) => (item.peerId === peerId ? { ...item, unreadCount: 0 } : item)),
    );
    this.api.markRead(peerId).catch((error: unknown) => {
      console.error('Could not mark the conversation as read', error);
    });
  }
}
