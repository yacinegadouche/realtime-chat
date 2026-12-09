import { TestBed } from '@angular/core/testing';
import type { ConversationSummary, Message, ServerEvent } from '@realtime-chat/shared';
import { Subject, filter } from 'rxjs';
import { AuthGateway } from '../auth/auth-gateway';
import { AuthStore } from '../auth/auth-store';
import { FakeAuthGateway } from '../auth/testing/fake-auth-gateway';
import { RealtimeClient } from '../realtime/realtime-client';
import { ConversationsApi } from './conversations-api';
import { InboxStore } from './inbox-store';

function summary(peerId: string, unreadCount: number, sentAt: string): ConversationSummary {
  return {
    conversationId: `DM#me#${peerId}`,
    peerId,
    peerUsername: peerId,
    lastMessage: { text: 'earlier', senderId: peerId, sentAt },
    unreadCount,
  };
}

function message(peerId: string, senderId: string, text: string): Message {
  return {
    messageId: text,
    conversationId: `DM#me#${peerId}`,
    senderId,
    text,
    sentAt: '2026-12-06T15:00:00.000Z',
    clientId: text,
  };
}

describe('InboxStore', () => {
  let list: ConversationSummary[];
  let markedRead: string[];
  let events: Subject<ServerEvent>;
  let opened: Subject<void>;
  let store: InboxStore;

  beforeEach(async () => {
    list = [
      summary('alex', 0, '2026-12-06T12:00:00.000Z'),
      summary('maya', 2, '2026-12-06T11:00:00.000Z'),
    ];
    markedRead = [];
    events = new Subject();
    opened = new Subject();
    const gateway = new FakeAuthGateway();
    gateway.user = { userId: 'me', username: 'sarah' };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        {
          provide: ConversationsApi,
          useValue: {
            list: () => Promise.resolve(list),
            markRead: (peerId: string) => {
              markedRead.push(peerId);
              return Promise.resolve();
            },
          },
        },
        {
          provide: RealtimeClient,
          useValue: {
            opened,
            on: (type: string) => events.pipe(filter((event) => event.type === type)),
          },
        },
      ],
    });
    await TestBed.inject(AuthStore).whenRestored();
    store = TestBed.inject(InboxStore);
    await store.load();
  });

  function setVisibility(state: DocumentVisibilityState): void {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
    document.dispatchEvent(new Event('visibilitychange'));
  }

  afterEach(() => {
    setVisibility('visible');
  });

  function peers(): [string, number][] {
    return store.conversations().map(({ peerId, unreadCount }) => [peerId, unreadCount]);
  }

  it('loads the conversations and counts unread messages', () => {
    expect(peers()).toEqual([
      ['alex', 0],
      ['maya', 2],
    ]);
    expect(store.totalUnread()).toBe(2);
  });

  it('moves a conversation to the top and counts a new message as unread', () => {
    events.next({ type: 'message', message: message('maya', 'maya', 'You there?') });

    expect(peers()).toEqual([
      ['maya', 3],
      ['alex', 0],
    ]);
    expect(store.conversations()[0]?.lastMessage.text).toBe('You there?');
  });

  it('does not count my own messages as unread', () => {
    events.next({ type: 'message', message: message('alex', 'me', 'On my way') });

    expect(peers()[0]).toEqual(['alex', 0]);
  });

  it('marks a conversation as read when it is opened', () => {
    store.open('maya');

    expect(peers()).toContainEqual(['maya', 0]);
    expect(markedRead).toEqual(['maya']);
  });

  it('keeps the open conversation read as messages arrive', () => {
    store.open('alex');

    events.next({ type: 'message', message: message('alex', 'alex', 'Hi!') });

    expect(peers()[0]).toEqual(['alex', 0]);
    expect(markedRead).toEqual(['alex', 'alex']);
  });

  it('clears the badge when the conversation is read on another device', () => {
    events.next({
      type: 'read',
      conversationId: 'DM#me#maya',
      userId: 'me',
      readAt: '2026-12-06T15:00:00.000Z',
    });

    expect(peers()).toContainEqual(['maya', 0]);
  });

  it('counts messages as unread while the open conversation is in a background tab', () => {
    store.open('alex');
    markedRead.length = 0;
    setVisibility('hidden');

    events.next({ type: 'message', message: message('alex', 'alex', 'Still there?') });

    expect(peers()[0]).toEqual(['alex', 1]);
    expect(markedRead).toEqual([]);
  });

  it('marks the open conversation as read when its tab comes back', () => {
    store.open('alex');
    setVisibility('hidden');
    events.next({ type: 'message', message: message('alex', 'alex', 'Still there?') });
    markedRead.length = 0;

    setVisibility('visible');

    expect(peers()[0]).toEqual(['alex', 0]);
    expect(markedRead).toEqual(['alex']);
  });

  it('waits for the tab to be visible before marking an opened conversation as read', () => {
    setVisibility('hidden');

    store.open('maya');

    expect(markedRead).toEqual([]);
    expect(peers()).toContainEqual(['maya', 2]);
  });

  it('reloads the list when a message starts a new conversation', async () => {
    list = [summary('karim', 1, '2026-12-06T15:00:00.000Z'), ...list];

    events.next({ type: 'message', message: message('karim', 'karim', 'Hello') });
    await Promise.resolve();

    expect(peers()[0]).toEqual(['karim', 1]);
  });
});
