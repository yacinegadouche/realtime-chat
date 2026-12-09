import type { Message } from '@realtime-chat/shared';
import { InMemoryConnectionRepository } from '../realtime/testing/in-memory-connection-repository';
import { RecordingBroadcaster } from '../realtime/testing/recording-broadcaster';
import { authenticatedEvent } from '../testing/events';
import { InMemoryUserRepository } from '../users/testing/in-memory-user-repository';
import { sendDirectMessage } from './send-direct-message';
import { InMemoryMessageRepository } from './testing/in-memory-message-repository';

const CLIENT_ID = '0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01';
const SENT_AT = '2026-12-06T12:00:00.000Z';

describe('sendDirectMessage', () => {
  let messages: InMemoryMessageRepository;
  let connections: InMemoryConnectionRepository;
  let broadcaster: RecordingBroadcaster;
  let handler: ReturnType<typeof sendDirectMessage>;

  beforeEach(async () => {
    const users = new InMemoryUserRepository();
    await users.saveIfAbsent({ userId: 'alex', username: 'alex', createdAt: SENT_AT });
    messages = new InMemoryMessageRepository();
    connections = new InMemoryConnectionRepository();
    broadcaster = new RecordingBroadcaster();
    handler = sendDirectMessage({
      users,
      messages,
      connections,
      broadcaster,
      now: () => new Date(SENT_AT),
      newId: () => 'message-1',
    });
  });

  function send(recipientId: string, body: unknown) {
    return handler(
      authenticatedEvent(
        { sub: 'sarah', username: 'sarah' },
        { pathParameters: { userId: recipientId }, body: JSON.stringify(body) },
      ),
    );
  }

  it('stores the message and pushes it to both people', async () => {
    await connections.add({ connectionId: 'sarah-laptop', userId: 'sarah' });
    await connections.add({ connectionId: 'alex-phone', userId: 'alex' });
    await connections.add({ connectionId: 'maya-tab', userId: 'maya' });

    const response = await send('alex', { text: ' Hey Alex! ', clientId: CLIENT_ID });

    const expected: Message = {
      messageId: 'message-1',
      conversationId: 'DM#alex#sarah',
      senderId: 'sarah',
      text: 'Hey Alex!',
      sentAt: SENT_AT,
      clientId: CLIENT_ID,
    };
    expect(response.statusCode).toBe(201);
    expect(JSON.parse(response.body ?? '')).toEqual(expected);
    expect(messages.messages).toEqual([expected]);
    expect(broadcaster.sent).toEqual([
      {
        connectionIds: ['sarah-laptop', 'alex-phone'],
        event: { type: 'message', message: expected },
      },
    ]);
  });

  it('adds the conversation to both lists, unread for the recipient only', async () => {
    await send('alex', { text: 'Hey Alex!', clientId: CLIENT_ID });

    expect(await messages.listForUser('alex')).toMatchObject([
      { peerId: 'sarah', peerUsername: 'sarah', unreadCount: 1 },
    ]);
    expect(await messages.listForUser('sarah')).toMatchObject([
      { peerId: 'alex', peerUsername: 'alex', unreadCount: 0 },
    ]);
  });

  it('sends a photo uploaded by the sender, and shows it as a photo in both lists', async () => {
    const image = { key: `media/sarah/${CLIENT_ID}.jpg`, width: 1600, height: 1200 };

    const response = await send('alex', { text: '', clientId: CLIENT_ID, image });

    expect(response.statusCode).toBe(201);
    expect(messages.messages[0]?.image).toEqual(image);
    expect((await messages.listForUser('alex'))[0]?.lastMessage).toMatchObject({
      text: '',
      hasImage: true,
    });
  });

  it("refuses a photo from someone else's folder", async () => {
    const image = { key: `media/maya/${CLIENT_ID}.jpg`, width: 10, height: 10 };

    const response = await send('alex', { text: 'look', clientId: CLIENT_ID, image });

    expect(response.statusCode).toBe(400);
    expect(messages.messages).toEqual([]);
  });

  it('refuses a message to yourself', async () => {
    const response = await send('sarah', { text: 'Hi me', clientId: CLIENT_ID });

    expect(response.statusCode).toBe(400);
    expect(messages.messages).toEqual([]);
  });

  it('refuses a message to an unknown user', async () => {
    const response = await send('ghost', { text: 'Hello?', clientId: CLIENT_ID });

    expect(response.statusCode).toBe(404);
  });

  it('explains an invalid message', async () => {
    const response = await send('alex', { text: '   ', clientId: CLIENT_ID });

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body ?? '')).toEqual({ message: 'Write a message first.' });
  });
});
