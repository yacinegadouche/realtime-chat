import { TestBed } from '@angular/core/testing';
import type { Message, SendMessageInput, ServerEvent } from '@realtime-chat/shared';
import { Subject, filter } from 'rxjs';
import { AuthGateway } from '../../core/auth/auth-gateway';
import { AuthStore } from '../../core/auth/auth-store';
import { FakeAuthGateway } from '../../core/auth/testing/fake-auth-gateway';
import { MessagesApi } from '../../core/messages/messages-api';
import { RealtimeClient } from '../../core/realtime/realtime-client';
import { UploadsApi } from '../../core/uploads/uploads-api';
import { ConversationStore } from './conversation-store';

function message(clientId: string, senderId: string, sentAt: string): Message {
  return {
    messageId: `id-${clientId}`,
    conversationId: 'DM#alex#me',
    senderId,
    text: clientId,
    sentAt,
    clientId,
  };
}

class FakeMessagesApi {
  history: Message[] = [];
  peerLastReadAt: string | null = null;
  failSend = false;
  readonly sent: SendMessageInput[] = [];

  loadHistory(): Promise<{ messages: Message[]; peerLastReadAt: string | null }> {
    return Promise.resolve({ messages: this.history, peerLastReadAt: this.peerLastReadAt });
  }

  send(_userId: string, input: SendMessageInput): Promise<Message> {
    this.sent.push(input);
    if (this.failSend) {
      return Promise.reject(new Error('offline'));
    }
    return Promise.resolve({
      ...message(input.clientId, 'me', '2026-12-06T12:05:00.000Z'),
      text: input.text,
    });
  }
}

describe('ConversationStore', () => {
  let api: FakeMessagesApi;
  let events: Subject<ServerEvent>;
  let opened: Subject<void>;
  let store: ConversationStore;
  let uploaded: number;
  let failUpload: boolean;

  beforeEach(async () => {
    api = new FakeMessagesApi();
    uploaded = 0;
    failUpload = false;
    events = new Subject();
    opened = new Subject();
    const gateway = new FakeAuthGateway();
    gateway.user = { userId: 'me', username: 'sarah' };
    TestBed.configureTestingModule({
      providers: [
        ConversationStore,
        { provide: AuthGateway, useValue: gateway },
        {
          provide: MessagesApi,
          useValue: {
            history: () => api.loadHistory(),
            send: (userId: string, input: SendMessageInput) => api.send(userId, input),
          },
        },
        {
          provide: UploadsApi,
          useValue: {
            upload: () => {
              uploaded += 1;
              return failUpload
                ? Promise.reject(new Error('offline'))
                : Promise.resolve('media/me/0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01.jpg');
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
    store = TestBed.inject(ConversationStore);
  });

  async function open(): Promise<void> {
    store.open('alex');
    await store.load();
  }

  it('loads the history', async () => {
    api.history = [message('hello', 'alex', '2026-12-06T12:00:00.000Z')];

    await open();

    expect(store.status()).toBe('loaded');
    expect(store.messages().map(({ text, status }) => [text, status])).toEqual([['hello', 'sent']]);
  });

  it('shows a sent message immediately, then confirms it', async () => {
    await open();

    const sending = store.send('Hi Alex');

    expect(store.messages().map(({ text, status }) => [text, status])).toEqual([
      ['Hi Alex', 'sending'],
    ]);

    await sending;

    expect(store.messages()).toHaveLength(1);
    expect(store.messages()[0]?.status).toBe('sent');
    expect(api.sent[0]?.clientId).toBe(store.messages()[0]?.clientId);
  });

  it('marks a message as failed and sends it again on retry', async () => {
    await open();
    api.failSend = true;

    await store.send('Are you there?');
    const failed = store.messages().at(0);
    if (!failed) {
      throw new Error('The message should be listed');
    }

    expect(failed.status).toBe('failed');

    api.failSend = false;
    await store.retry(failed.clientId);

    expect(store.messages()[0]?.status).toBe('sent');
    expect(api.sent.map(({ clientId }) => clientId)).toEqual([failed.clientId, failed.clientId]);
  });

  it('shows a photo right away, uploads it, then sends it with its caption', async () => {
    await open();
    const photo = {
      blob: new Blob(['photo']),
      contentType: 'image/jpeg' as const,
      width: 4,
      height: 3,
    };

    const sending = store.sendPhoto(photo, 'The view');

    expect(store.messages()[0]).toMatchObject({
      text: 'The view',
      status: 'sending',
      image: { key: '', width: 4, height: 3 },
    });
    expect(store.messages()[0]?.localImageUrl).toMatch(/^blob:/);

    await sending;

    expect(api.sent[0]).toMatchObject({
      text: 'The view',
      image: { key: 'media/me/0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01.jpg', width: 4, height: 3 },
    });
    expect(store.messages()[0]?.status).toBe('sent');
  });

  it('does not upload a photo twice when only sending the message failed', async () => {
    await open();
    api.failSend = true;
    await store.sendPhoto(
      { blob: new Blob(['photo']), contentType: 'image/jpeg', width: 4, height: 3 },
      '',
    );
    const failed = store.messages().at(0);
    if (!failed) {
      throw new Error('The photo should be listed');
    }

    api.failSend = false;
    await store.retry(failed.clientId);

    expect(uploaded).toBe(1);
    expect(store.messages()[0]?.status).toBe('sent');
  });

  it('uploads again on retry when the upload itself failed', async () => {
    await open();
    failUpload = true;
    await store.sendPhoto(
      { blob: new Blob(['photo']), contentType: 'image/jpeg', width: 4, height: 3 },
      '',
    );
    const failed = store.messages().at(0);
    if (!failed) {
      throw new Error('The photo should be listed');
    }

    failUpload = false;
    await store.retry(failed.clientId);

    expect(uploaded).toBe(2);
    expect(store.messages()[0]?.status).toBe('sent');
  });

  it('adds messages received in this conversation only', async () => {
    await open();

    events.next({ type: 'message', message: message('live', 'alex', '2026-12-06T12:01:00.000Z') });
    events.next({
      type: 'message',
      message: {
        ...message('elsewhere', 'maya', '2026-12-06T12:02:00.000Z'),
        conversationId: 'DM#maya#me',
      },
    });

    expect(store.messages().map(({ text }) => text)).toEqual(['live']);
  });

  it('knows when the other person last read the conversation', async () => {
    api.peerLastReadAt = '2026-12-06T12:10:00.000Z';
    await open();

    expect(store.peerReadAt()).toBe('2026-12-06T12:10:00.000Z');

    events.next({
      type: 'read',
      conversationId: 'DM#alex#me',
      userId: 'alex',
      readAt: '2026-12-06T12:20:00.000Z',
    });
    events.next({
      type: 'read',
      conversationId: 'DM#alex#me',
      userId: 'me',
      readAt: '2026-12-06T12:30:00.000Z',
    });

    expect(store.peerReadAt()).toBe('2026-12-06T12:20:00.000Z');
  });

  it('does not duplicate a message received both live and in the history', async () => {
    await open();
    const live = message('once', 'alex', '2026-12-06T12:01:00.000Z');
    events.next({ type: 'message', message: live });

    api.history = [live];
    opened.next();
    await store.load();

    expect(store.messages().map(({ text }) => text)).toEqual(['once']);
  });
});
