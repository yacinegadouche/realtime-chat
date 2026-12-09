import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RUNTIME_CONFIG } from '../config/runtime-config';
import { TEST_RUNTIME_CONFIG } from '../config/testing/test-runtime-config';
import { ConversationsApi } from './conversations-api';

const summary = {
  conversationId: 'DM#alex#sarah',
  peerId: 'alex',
  peerUsername: 'alex',
  lastMessage: { text: 'Hi', senderId: 'alex', sentAt: '2026-12-06T12:00:00.000Z' },
  unreadCount: 1,
};

describe('ConversationsApi', () => {
  let api: ConversationsApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: RUNTIME_CONFIG, useValue: TEST_RUNTIME_CONFIG },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(ConversationsApi);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
  });

  it('loads the conversation list', async () => {
    const list = api.list();

    backend.expectOne('https://api.example.com/conversations').flush({ conversations: [summary] });

    await expect(list).resolves.toEqual([summary]);
  });

  it('marks a conversation as read', async () => {
    const done = api.markRead('alex');

    const request = backend.expectOne('https://api.example.com/dm/alex/read');
    expect(request.request.method).toBe('POST');
    request.flush(null, { status: 204, statusText: 'No Content' });

    await expect(done).resolves.toBeUndefined();
  });
});
