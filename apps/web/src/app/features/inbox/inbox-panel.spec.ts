import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { ConversationSummary } from '@realtime-chat/shared';
import { AuthGateway } from '../../core/auth/auth-gateway';
import { AuthStore } from '../../core/auth/auth-store';
import { FakeAuthGateway } from '../../core/auth/testing/fake-auth-gateway';
import { InboxStore } from '../../core/conversations/inbox-store';
import { PresenceStore } from '../../core/realtime/presence-store';
import { TypingStore } from '../../core/realtime/typing-store';
import { routedElement, textOf } from '../../testing/dom';
import { InboxPanel } from './inbox-panel';

function summary(peerId: string, senderId: string, text: string, unreadCount: number) {
  return {
    conversationId: `DM#me#${peerId}`,
    peerId,
    peerUsername: peerId,
    lastMessage: { text, senderId, sentAt: new Date().toISOString() },
    unreadCount,
  };
}

describe('InboxPanel', () => {
  const conversations = signal<ConversationSummary[]>([]);
  const status = signal<'idle' | 'loading' | 'loaded' | 'error'>('loaded');
  const typing = signal<ReadonlySet<string>>(new Set());

  async function render(url = '/') {
    const gateway = new FakeAuthGateway();
    gateway.user = { userId: 'me', username: 'sarah' };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        { provide: InboxStore, useValue: { conversations, status, load: () => undefined } },
        { provide: PresenceStore, useValue: { online: signal(new Set(['alex'])) } },
        { provide: TypingStore, useValue: { typing } },
        provideRouter([
          { path: '', component: InboxPanel },
          { path: 'dm/:userId', component: InboxPanel },
        ]),
      ],
    });
    await TestBed.inject(AuthStore).whenRestored();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return { harness, root: routedElement(harness) };
  }

  function rows(root: HTMLElement): HTMLAnchorElement[] {
    return [...root.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Conversations"] a')];
  }

  function row(root: HTMLElement, index: number): HTMLAnchorElement {
    const found = rows(root).at(index);
    if (!found) {
      throw new Error(`No conversation at position ${String(index)}`);
    }
    return found;
  }

  it('lists conversations with a preview and the unread count', async () => {
    conversations.set([
      summary('maya', 'maya', 'You there?', 2),
      summary('alex', 'me', 'See you tomorrow', 0),
    ]);
    const { root } = await render();

    const maya = row(root, 0);
    const alex = row(root, 1);

    expect(maya.getAttribute('href')).toBe('/dm/maya');
    expect(textOf(maya, '[aria-label="2 unread"]')).toBe('2');
    expect(maya.textContent).toContain('You there?');
    expect(alex.textContent).toContain('You: See you tomorrow');
    expect(alex.querySelector('[aria-label="alex, Online"]')).not.toBeNull();
  });

  it('shows who is typing instead of their last message', async () => {
    conversations.set([summary('maya', 'maya', 'You there?', 0)]);
    typing.set(new Set(['maya']));
    const { root } = await render();

    expect(row(root, 0).textContent).toContain('typing…');
    expect(row(root, 0).textContent).not.toContain('You there?');

    typing.set(new Set());
  });

  it('shows a photo as "Photo" in the preview', async () => {
    const photo = summary('maya', 'maya', '', 0);
    conversations.set([{ ...photo, lastMessage: { ...photo.lastMessage, hasImage: true } }]);
    const { root } = await render();

    expect(row(root, 0).textContent).toContain('Photo');
  });

  it('highlights the open conversation', async () => {
    conversations.set([summary('maya', 'maya', 'Hi', 0), summary('alex', 'alex', 'Hey', 0)]);
    const { root } = await render('/dm/alex');

    expect(rows(root).map((row) => row.getAttribute('aria-current'))).toEqual([null, 'page']);
  });

  it('invites to start a first conversation', async () => {
    conversations.set([]);
    const { root } = await render();

    expect(textOf(root, 'nav p')).toBe('No conversations yet');
    expect(root.querySelector('nav a')?.getAttribute('href')).toBe('/people');
  });

  it('announces that conversations are loading', async () => {
    status.set('loading');
    const { root } = await render();

    expect(textOf(root, '[role="status"]')).toBe('Loading conversations…');
    status.set('loaded');
  });
});
