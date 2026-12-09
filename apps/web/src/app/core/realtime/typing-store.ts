import { Injectable, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthStore } from '../auth/auth-store';
import { RealtimeClient } from './realtime-client';

/** While the user keeps typing, tell the other person at most this often. */
export const TYPING_THROTTLE_MS = 3000;
/** Without news for this long, the other person is considered to have stopped typing. */
export const TYPING_TIMEOUT_MS = 5000;

/**
 * Who is typing to the signed-in user, and the throttled "I am typing" signal sent the other
 * way. Typing events are fire-and-forget: a lost one only shortens the indicator.
 */
@Injectable({ providedIn: 'root' })
export class TypingStore {
  private readonly realtime = inject(RealtimeClient);
  private readonly auth = inject(AuthStore);
  private readonly typingUserIds = signal<ReadonlySet<string>>(new Set());
  private readonly expiries = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly lastSent = new Map<string, number>();

  /** The people currently typing to the signed-in user. */
  readonly typing = this.typingUserIds.asReadonly();

  constructor() {
    this.realtime
      .on('typing')
      .pipe(takeUntilDestroyed())
      .subscribe(({ userId }) => {
        this.markTyping(userId);
      });
    // The message they were typing has arrived.
    this.realtime
      .on('message')
      .pipe(takeUntilDestroyed())
      .subscribe(({ message }) => {
        this.clear(message.senderId);
      });
    effect(() => {
      if (!this.auth.isSignedIn()) {
        for (const userId of this.expiries.keys()) {
          this.clear(userId);
        }
        this.lastSent.clear();
      }
    });
  }

  /** The user typed something for this person. */
  notify(peerId: string): void {
    const now = Date.now();
    if (now - (this.lastSent.get(peerId) ?? 0) < TYPING_THROTTLE_MS) {
      return;
    }
    this.lastSent.set(peerId, now);
    this.realtime.send({ action: 'typing', to: peerId });
  }

  /** The user sent their message: the next keystroke starts a new "typing" right away. */
  sent(peerId: string): void {
    this.lastSent.delete(peerId);
  }

  private markTyping(userId: string): void {
    clearTimeout(this.expiries.get(userId));
    this.expiries.set(
      userId,
      setTimeout(() => {
        this.clear(userId);
      }, TYPING_TIMEOUT_MS),
    );
    if (!this.typingUserIds().has(userId)) {
      this.typingUserIds.update((current) => new Set(current).add(userId));
    }
  }

  private clear(userId: string): void {
    clearTimeout(this.expiries.get(userId));
    this.expiries.delete(userId);
    if (this.typingUserIds().has(userId)) {
      this.typingUserIds.update((current) => {
        const next = new Set(current);
        next.delete(userId);
        return next;
      });
    }
  }
}
