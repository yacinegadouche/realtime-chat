import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RUNTIME_CONFIG } from '../config/runtime-config';
import { TEST_RUNTIME_CONFIG } from '../config/testing/test-runtime-config';
import { MessagesApi } from './messages-api';

const message = {
  messageId: 'm1',
  conversationId: 'DM#alex#sarah',
  senderId: 'alex',
  text: 'Hi!',
  sentAt: '2026-12-06T12:00:00.000Z',
  clientId: 'c1',
};

describe('MessagesApi', () => {
  let api: MessagesApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: RUNTIME_CONFIG, useValue: TEST_RUNTIME_CONFIG },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(MessagesApi);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
  });

  it('loads the history of a conversation', async () => {
    const history = api.history('alex');

    backend
      .expectOne('https://api.example.com/dm/alex/messages')
      .flush({ messages: [message], peerLastReadAt: null });

    await expect(history).resolves.toEqual({ messages: [message], peerLastReadAt: null });
  });

  it('sends a message', async () => {
    const sent = api.send('alex', { text: 'Hi!', clientId: 'c1' });

    const request = backend.expectOne('https://api.example.com/dm/alex/messages');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ text: 'Hi!', clientId: 'c1' });
    request.flush(message);

    await expect(sent).resolves.toEqual(message);
  });
});
