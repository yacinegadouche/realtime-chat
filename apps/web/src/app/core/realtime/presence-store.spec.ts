import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { ServerEvent } from '@realtime-chat/shared';
import { Subject, filter } from 'rxjs';
import { AuthGateway } from '../auth/auth-gateway';
import { FakeAuthGateway } from '../auth/testing/fake-auth-gateway';
import { RUNTIME_CONFIG } from '../config/runtime-config';
import { TEST_RUNTIME_CONFIG } from '../config/testing/test-runtime-config';
import { PresenceStore } from './presence-store';
import { RealtimeClient } from './realtime-client';

describe('PresenceStore', () => {
  let opened: Subject<void>;
  let events: Subject<ServerEvent>;
  let backend: HttpTestingController;
  let store: PresenceStore;

  beforeEach(() => {
    opened = new Subject();
    events = new Subject();
    const gateway = new FakeAuthGateway();
    gateway.user = { userId: 'me', username: 'sarah' };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        { provide: RUNTIME_CONFIG, useValue: TEST_RUNTIME_CONFIG },
        {
          provide: RealtimeClient,
          useValue: {
            opened,
            on: (type: string) => events.pipe(filter((event) => event.type === type)),
          },
        },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    store = TestBed.inject(PresenceStore);
  });

  async function connect(onlineUserIds: string[]): Promise<void> {
    opened.next();
    backend.expectOne('https://api.example.com/presence').flush({ userIds: onlineUserIds });
    await Promise.resolve();
  }

  it('loads who is online when the connection opens', async () => {
    await connect(['alex', 'maya']);

    expect(store.isOnline('alex')).toBe(true);
    expect(store.isOnline('nadia')).toBe(false);
  });

  it('applies presence events as they arrive', async () => {
    await connect(['alex']);

    events.next({ type: 'presence', userId: 'nadia', online: true });
    events.next({ type: 'presence', userId: 'alex', online: false });

    expect(store.isOnline('nadia')).toBe(true);
    expect(store.isOnline('alex')).toBe(false);
  });

  it('catches up after a reconnection', async () => {
    await connect(['alex']);

    await connect(['maya']);

    expect(store.isOnline('alex')).toBe(false);
    expect(store.isOnline('maya')).toBe(true);
  });
});
