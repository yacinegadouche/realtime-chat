import { TestBed } from '@angular/core/testing';
import type { ServerEvent } from '@realtime-chat/shared';
import { Subject, filter } from 'rxjs';
import { AuthGateway } from '../auth/auth-gateway';
import { FakeAuthGateway } from '../auth/testing/fake-auth-gateway';
import { RealtimeClient } from './realtime-client';
import { TYPING_THROTTLE_MS, TYPING_TIMEOUT_MS, TypingStore } from './typing-store';

describe('TypingStore', () => {
  let events: Subject<ServerEvent>;
  let sent: unknown[];
  let store: TypingStore;

  beforeEach(() => {
    vi.useFakeTimers();
    events = new Subject();
    sent = [];
    const gateway = new FakeAuthGateway();
    gateway.user = { userId: 'me', username: 'sarah' };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        {
          provide: RealtimeClient,
          useValue: {
            on: (type: string) => events.pipe(filter((event) => event.type === type)),
            send: (action: unknown) => sent.push(action),
          },
        },
      ],
    });
    store = TestBed.inject(TypingStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function typing(userId: string): void {
    events.next({ type: 'typing', conversationId: `DM#me#${userId}`, userId });
  }

  it('shows who is typing until they stop for a few seconds', () => {
    typing('alex');

    expect(store.typing().has('alex')).toBe(true);

    vi.advanceTimersByTime(TYPING_TIMEOUT_MS - 1);
    typing('alex');
    vi.advanceTimersByTime(TYPING_TIMEOUT_MS - 1);

    expect(store.typing().has('alex')).toBe(true);

    vi.advanceTimersByTime(1);

    expect(store.typing().has('alex')).toBe(false);
  });

  it('stops showing the indicator when their message arrives', () => {
    typing('alex');

    events.next({
      type: 'message',
      message: {
        messageId: 'm1',
        conversationId: 'DM#alex#me',
        senderId: 'alex',
        text: 'Hi!',
        sentAt: '2026-12-09T12:00:00.000Z',
        clientId: 'c1',
      },
    });

    expect(store.typing().has('alex')).toBe(false);
  });

  it('tells the other person at most every few seconds while typing', () => {
    store.notify('alex');
    store.notify('alex');
    vi.advanceTimersByTime(TYPING_THROTTLE_MS);
    store.notify('alex');

    expect(sent).toEqual([
      { action: 'typing', to: 'alex' },
      { action: 'typing', to: 'alex' },
    ]);
  });

  it('starts again right away after a message is sent', () => {
    store.notify('alex');
    store.sent('alex');
    store.notify('alex');

    expect(sent).toHaveLength(2);
  });
});
