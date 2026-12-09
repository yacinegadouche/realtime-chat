import { TestBed } from '@angular/core/testing';
import type { ServerEvent } from '@realtime-chat/shared';
import { AuthGateway } from '../auth/auth-gateway';
import { AuthStore } from '../auth/auth-store';
import { FakeAuthGateway } from '../auth/testing/fake-auth-gateway';
import { RUNTIME_CONFIG } from '../config/runtime-config';
import { TEST_RUNTIME_CONFIG } from '../config/testing/test-runtime-config';
import { PING_INTERVAL_MS, RealtimeClient, WEB_SOCKET_FACTORY } from './realtime-client';
import { FakeWebSocket, fakeWebSocketFactory } from './testing/fake-web-socket';

describe('RealtimeClient', () => {
  let gateway: FakeAuthGateway;

  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.instances = [];
    gateway = new FakeAuthGateway();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        { provide: RUNTIME_CONFIG, useValue: TEST_RUNTIME_CONFIG },
        { provide: WEB_SOCKET_FACTORY, useValue: fakeWebSocketFactory },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function start(): Promise<RealtimeClient> {
    const client = TestBed.inject(RealtimeClient);
    await TestBed.inject(AuthStore).whenRestored();
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(0);
    return client;
  }

  it('stays offline while signed out', async () => {
    const client = await start();

    expect(client.status()).toBe('offline');
    expect(FakeWebSocket.instances).toEqual([]);
  });

  it('connects with the access token once signed in', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    const client = await start();

    expect(FakeWebSocket.latest().url).toBe('wss://realtime.example.com/live?token=test-token');

    FakeWebSocket.latest().open();

    expect(client.status()).toBe('online');
  });

  it('publishes valid events and ignores anything else', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    const client = await start();
    const events: ServerEvent[] = [];
    client.events.subscribe((event) => events.push(event));
    FakeWebSocket.latest().open();

    FakeWebSocket.latest().receive({ type: 'presence', userId: 'alex', online: true });
    FakeWebSocket.latest().receive({ type: 'mystery' });

    expect(events).toEqual([{ type: 'presence', userId: 'alex', online: true }]);
  });

  it('filters events by type', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    const client = await start();
    const presence: string[] = [];
    client.on('presence').subscribe((event) => presence.push(event.userId));
    FakeWebSocket.latest().open();

    FakeWebSocket.latest().receive({
      type: 'message',
      message: {
        messageId: 'm1',
        conversationId: 'DM#alex#sarah',
        senderId: 'alex',
        text: 'Hi!',
        sentAt: '2026-12-06T12:00:00.000Z',
        clientId: 'c1',
      },
    });
    FakeWebSocket.latest().receive({ type: 'presence', userId: 'alex', online: true });

    expect(presence).toEqual(['alex']);
  });

  it('pings the server to keep the connection alive', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    await start();
    FakeWebSocket.latest().open();

    await vi.advanceTimersByTimeAsync(PING_INTERVAL_MS);

    expect(FakeWebSocket.latest().sent).toEqual([JSON.stringify({ action: 'ping' })]);
  });

  it('reconnects after the connection drops', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    const client = await start();
    FakeWebSocket.latest().open();

    FakeWebSocket.latest().drop();

    expect(client.status()).toBe('connecting');

    await vi.advanceTimersByTimeAsync(1000);

    expect(FakeWebSocket.instances).toHaveLength(2);
  });

  it('reconnects at once when the tab comes back to the foreground', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    await start();
    FakeWebSocket.latest().open();
    FakeWebSocket.latest().drop();

    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);

    expect(FakeWebSocket.instances).toHaveLength(2);
  });

  it('reconnects at once when the network comes back', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    await start();
    FakeWebSocket.latest().open();
    FakeWebSocket.latest().drop();

    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);

    expect(FakeWebSocket.instances).toHaveLength(2);
  });

  it('asks listeners to catch up when the tab comes back while connected', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    const client = await start();
    let catchUps = 0;
    client.opened.subscribe(() => (catchUps += 1));
    FakeWebSocket.latest().open();

    document.dispatchEvent(new Event('visibilitychange'));

    expect(catchUps).toBe(2);
    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it('sends actions only while connected', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    const client = await start();

    client.send({ action: 'typing', to: 'alex' });
    FakeWebSocket.latest().open();
    client.send({ action: 'typing', to: 'alex' });

    expect(FakeWebSocket.latest().sent).toEqual([JSON.stringify({ action: 'typing', to: 'alex' })]);
  });

  it('closes the connection on sign-out', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    const client = await start();
    const socket = FakeWebSocket.latest();
    socket.open();

    await TestBed.inject(AuthStore).signOut();
    TestBed.tick();

    expect(socket.closed).toBe(true);
    expect(client.status()).toBe('offline');
  });
});
