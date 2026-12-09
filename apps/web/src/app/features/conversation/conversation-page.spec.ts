import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { ServerEvent } from '@realtime-chat/shared';
import { Subject, filter } from 'rxjs';
import { AuthGateway } from '../../core/auth/auth-gateway';
import { AuthStore } from '../../core/auth/auth-store';
import { FakeAuthGateway } from '../../core/auth/testing/fake-auth-gateway';
import { InboxStore } from '../../core/conversations/inbox-store';
import { RUNTIME_CONFIG } from '../../core/config/runtime-config';
import { TEST_RUNTIME_CONFIG } from '../../core/config/testing/test-runtime-config';
import { PresenceStore } from '../../core/realtime/presence-store';
import { RealtimeClient } from '../../core/realtime/realtime-client';
import { IMAGE_PROCESSOR, PhotoError } from '../../core/uploads/image-processor';
import { UploadsApi } from '../../core/uploads/uploads-api';
import { routedElement, submitForm, textOf, typeInto } from '../../testing/dom';
import { ConversationPage } from './conversation-page';

const USERS_URL = 'https://api.example.com/users';
const MESSAGES_URL = 'https://api.example.com/dm/alex/messages';

const people = [
  { userId: 'me', username: 'sarah', createdAt: '2026-12-01T12:00:00.000Z' },
  { userId: 'alex', username: 'alex', createdAt: '2026-12-01T12:00:00.000Z' },
];

function message(text: string, senderId: string) {
  return {
    messageId: `id-${text}`,
    conversationId: 'DM#alex#me',
    senderId,
    text,
    sentAt: '2026-12-06T12:00:00.000Z',
    clientId: `client-${text}`,
  };
}

describe('ConversationPage', () => {
  let backend: HttpTestingController;
  let events: Subject<ServerEvent>;
  let opened: string[];
  let sent: unknown[];
  let processImage: (file: File) => Promise<unknown>;

  async function render(url = '/dm/alex') {
    events = new Subject();
    opened = [];
    sent = [];
    processImage = () =>
      Promise.resolve({
        blob: new Blob(['photo']),
        contentType: 'image/jpeg',
        width: 4,
        height: 3,
      });
    const gateway = new FakeAuthGateway();
    gateway.user = { userId: 'me', username: 'sarah' };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        { provide: RUNTIME_CONFIG, useValue: TEST_RUNTIME_CONFIG },
        { provide: PresenceStore, useValue: { online: signal(new Set(['alex'])) } },
        {
          provide: InboxStore,
          useValue: { open: (peerId: string) => opened.push(peerId), close: () => undefined },
        },
        {
          provide: RealtimeClient,
          useValue: {
            opened: new Subject<void>(),
            on: (type: string) => events.pipe(filter((event) => event.type === type)),
            send: (action: unknown) => sent.push(action),
          },
        },
        { provide: IMAGE_PROCESSOR, useValue: (file: File) => processImage(file) },
        {
          provide: UploadsApi,
          useValue: {
            upload: () => Promise.resolve('media/me/0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01.jpg'),
          },
        },
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [{ path: 'dm/:userId', component: ConversationPage }],
          withComponentInputBinding(),
        ),
      ],
    });
    await TestBed.inject(AuthStore).whenRestored();
    backend = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return { harness, root: routedElement(harness) };
  }

  async function load(
    harness: RouterTestingHarness,
    history: object[],
    readAt: string | null = null,
  ) {
    backend.expectOne(USERS_URL).flush(people);
    backend.expectOne(MESSAGES_URL).flush({ messages: history, peerLastReadAt: readAt });
    await harness.fixture.whenStable();
  }

  function bubbles(root: HTMLElement): string[] {
    return [...root.querySelectorAll('[role="log"] p.max-w-\\[78\\%\\]')].map((bubble) =>
      bubble.textContent.trim(),
    );
  }

  it('shows the other person and the conversation', async () => {
    const { harness, root } = await render();

    await load(harness, [message('Hey Sarah!', 'alex'), message('Hi Alex', 'me')]);

    expect(textOf(root, 'header h1')).toBe('alex');
    expect(root.querySelector('[aria-label="alex, Online"]')).not.toBeNull();
    expect(bubbles(root)).toEqual(['Hey Sarah!', 'Hi Alex']);
  });

  it('marks the conversation as read in the conversation list', async () => {
    const { harness } = await render();

    await load(harness, []);

    expect(opened).toEqual(['alex']);
  });

  it('invites to start an empty conversation', async () => {
    const { harness, root } = await render();

    await load(harness, []);

    expect(textOf(root, '[role="log"] p')).toBe('Say hi to alex 👋');
  });

  it('shows a sent message right away and sends it to the API', async () => {
    const { harness, root } = await render();
    await load(harness, []);

    typeInto(root, '#composer', 'Lunch tomorrow?');
    submitForm(root);
    await harness.fixture.whenStable();

    expect(bubbles(root)).toEqual(['Lunch tomorrow?']);
    expect(root.querySelector<HTMLInputElement>('#composer')?.value).toBe('');

    const request = backend.expectOne((req) => req.method === 'POST' && req.url === MESSAGES_URL);
    expect(request.request.body).toMatchObject({ text: 'Lunch tomorrow?' });
  });

  it('offers to try again when a message could not be sent', async () => {
    const { harness, root } = await render();
    await load(harness, []);

    typeInto(root, '#composer', 'Hello?');
    submitForm(root);
    backend
      .expectOne((req) => req.method === 'POST')
      .flush({ message: 'Internal server error.' }, { status: 500, statusText: 'Error' });
    await harness.fixture.whenStable();

    expect(textOf(root, '[role="log"] button')).toBe('Not delivered. Tap to try again.');
  });

  it('displays messages as they arrive', async () => {
    const { harness, root } = await render();
    await load(harness, []);

    events.next({ type: 'message', message: message('Are you free?', 'alex') });
    await harness.fixture.whenStable();

    expect(bubbles(root)).toEqual(['Are you free?']);
  });

  it('shows when the other person is typing', async () => {
    const { harness, root } = await render();
    await load(harness, []);

    events.next({ type: 'typing', conversationId: 'DM#alex#me', userId: 'alex' });
    await harness.fixture.whenStable();

    expect(textOf(root, '[role="log"] .sr-only')).toBe('alex is typing');
  });

  it('sends with Enter right after the last keystroke', async () => {
    const { harness, root } = await render();
    await load(harness, []);

    typeInto(root, '#composer', 'Quick one');
    submitForm(root);

    expect(backend.match((req) => req.method === 'POST')).toHaveLength(1);
    expect(root.querySelector<HTMLInputElement>('#composer')?.value).toBe('');
  });

  it('tells the other person while the user types', async () => {
    const { harness, root } = await render();
    await load(harness, []);

    typeInto(root, '#composer', 'Hel');
    typeInto(root, '#composer', 'Hello');

    expect(sent).toEqual([{ action: 'typing', to: 'alex' }]);
  });

  it('shows Delivered under my last message until it is read', async () => {
    const { harness, root } = await render();

    await load(harness, [message('Hey Sarah!', 'alex'), message('Lunch tomorrow?', 'me')]);

    expect(textOf(root, '[role="log"] p.text-right')).toBe('Delivered');
  });

  it('shows Read with the time once the other person has seen my last message', async () => {
    const { harness, root } = await render();
    await load(harness, [message('Lunch tomorrow?', 'me')], '2026-12-06T12:00:00.000Z');

    expect(textOf(root, '[role="log"] p.text-right')).toMatch(/^Read /);
  });

  it('shows no receipt once the other person has replied', async () => {
    const { harness, root } = await render();

    await load(harness, [message('Lunch tomorrow?', 'me'), message('Sure!', 'alex')]);

    expect(root.querySelector('[role="log"] p.text-right')).toBeNull();
  });

  async function pickPhoto(root: HTMLElement): Promise<void> {
    const input = root.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error('No photo picker');
    }
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [new File(['photo'], 'view.jpg', { type: 'image/jpeg' })],
    });
    input.dispatchEvent(new Event('change'));
    await new Promise((resolve) => setTimeout(resolve));
  }

  it('shows a picked photo right away and sends it with the typed caption', async () => {
    const { harness, root } = await render();
    await load(harness, []);
    typeInto(root, '#composer', 'The view');

    await pickPhoto(root);
    await harness.fixture.whenStable();

    expect(root.querySelector('[role="log"] img')?.getAttribute('alt')).toBe('Photo you sent');
    const request = backend.expectOne((req) => req.method === 'POST' && req.url === MESSAGES_URL);
    expect(request.request.body).toMatchObject({
      text: 'The view',
      image: { key: 'media/me/0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01.jpg', width: 4, height: 3 },
    });
  });

  it('explains why a photo cannot be sent', async () => {
    const { harness, root } = await render();
    await load(harness, []);
    processImage = () =>
      Promise.reject(new PhotoError('This photo is too large. The limit is 5 MB.'));

    await pickPhoto(root);
    await harness.fixture.whenStable();

    expect(textOf(root, 'p[role="alert"]')).toBe('This photo is too large. The limit is 5 MB.');
  });

  it('shows photos received from the other person from the media address', async () => {
    const { harness, root } = await render();
    await load(harness, [
      {
        ...message('', 'alex'),
        image: { key: 'media/alex/0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01.jpg', width: 4, height: 3 },
      },
    ]);

    const image = root.querySelector('[role="log"] img');
    expect(image?.getAttribute('src')).toBe(
      'https://cdn.example.com/media/alex/0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01.jpg',
    );
    expect(image?.getAttribute('alt')).toBe('Photo from alex');
  });

  it('explains when the person does not exist', async () => {
    const { harness, root } = await render('/dm/ghost');

    backend.expectOne(USERS_URL).flush(people);
    backend
      .expectOne('https://api.example.com/dm/ghost/messages')
      .flush({ messages: [], peerLastReadAt: null });
    await harness.fixture.whenStable();

    expect(textOf(root, 'main h1')).toBe('Conversation not found');
  });
});
