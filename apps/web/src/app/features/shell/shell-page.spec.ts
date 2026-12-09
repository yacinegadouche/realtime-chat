import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthGateway } from '../../core/auth/auth-gateway';
import { AuthStore } from '../../core/auth/auth-store';
import { FakeAuthGateway } from '../../core/auth/testing/fake-auth-gateway';
import { InboxStore } from '../../core/conversations/inbox-store';
import { PresenceStore } from '../../core/realtime/presence-store';
import { TypingStore } from '../../core/realtime/typing-store';
import { routedElement } from '../../testing/dom';
import { ShellPage } from './shell-page';

@Component({ template: '<p>conversation</p>' })
class Conversation {}

describe('ShellPage', () => {
  async function render(url: string) {
    const gateway = new FakeAuthGateway();
    gateway.user = { userId: 'me', username: 'sarah' };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        {
          provide: InboxStore,
          useValue: { conversations: signal([]), status: signal('loaded'), load: () => undefined },
        },
        { provide: PresenceStore, useValue: { online: signal(new Set()) } },
        { provide: TypingStore, useValue: { typing: signal(new Set()) } },
        provideRouter([
          {
            path: '',
            component: ShellPage,
            children: [
              { path: '', pathMatch: 'full', component: Conversation },
              { path: 'dm/:userId', component: Conversation },
            ],
          },
        ]),
      ],
    });
    await TestBed.inject(AuthStore).whenRestored();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    const root = routedElement(harness);
    return {
      list: root.querySelector('aside')?.className ?? '',
      screen: root.querySelector('aside + div')?.className ?? '',
    };
  }

  it('shows the conversation list on phones at the home page', async () => {
    const { list, screen } = await render('/');

    expect(list).toContain('flex');
    expect(list).not.toContain('hidden');
    expect(screen).toContain('hidden lg:flex');
  });

  it('shows the open screen on phones, and both side by side on large screens', async () => {
    const { list, screen } = await render('/dm/alex');

    expect(list).toContain('hidden lg:flex');
    expect(screen).not.toContain('hidden');
  });
});
