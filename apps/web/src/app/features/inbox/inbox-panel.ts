import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthStore } from '../../core/auth/auth-store';
import { InboxStore } from '../../core/conversations/inbox-store';
import { PresenceStore } from '../../core/realtime/presence-store';
import { TypingStore } from '../../core/realtime/typing-store';
import { Avatar } from '../../shared/ui/avatar/avatar';
import { Button } from '../../shared/ui/button/button';
import { ThemeToggle } from '../../shared/ui/theme-toggle/theme-toggle';
import { conversationTimeLabel } from './time-label';

function previewOf(
  { text, senderId, hasImage }: { text: string; senderId: string; hasImage?: boolean },
  me: string | undefined,
): string {
  const content = text || (hasImage ? 'Photo' : '');
  return senderId === me ? `You: ${content}` : content;
}

/** The conversation list: the home screen on phones, the left column on larger screens. */
@Component({
  selector: 'app-inbox-panel',
  imports: [Avatar, Button, RouterLink, RouterLinkActive, ThemeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <header class="flex items-center justify-between gap-2 px-2 pt-2">
      <app-theme-toggle />
      <div class="flex min-w-0 items-center gap-1">
        <app-avatar [name]="username()" size="sm" />
        <button appButton variant="ghost" type="button" (click)="signOut()">Sign out</button>
      </div>
    </header>

    <div class="flex items-center justify-between px-5 pt-1 pb-3">
      <h1 class="text-[34px] font-bold tracking-tight">Messages</h1>
      <a
        routerLink="/people"
        aria-label="New message"
        title="New message"
        class="grid size-11 place-items-center rounded-xl text-accent transition-colors hover:bg-field"
      >
        <svg
          aria-hidden="true"
          width="23"
          height="23"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.4 2.6a2.1 2.1 0 1 1 3 3L12 15l-4 1 1-4z" />
        </svg>
      </a>
    </div>

    <div class="px-4 pb-3">
      <label for="inbox-search" class="sr-only">Search conversations</label>
      <div class="flex h-10 items-center gap-2 rounded-xl bg-field px-3 text-fg-muted">
        <svg
          aria-hidden="true"
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          #search
          id="inbox-search"
          type="search"
          placeholder="Search"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          class="min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-muted"
          (input)="query.set(search.value)"
        />
      </div>
    </div>

    <nav aria-label="Conversations" class="min-h-0 flex-1 overflow-y-auto pb-2">
      @switch (inbox.status()) {
        @case ('error') {
          <div class="flex flex-col items-center gap-3 px-6 py-12 text-center" role="alert">
            <p class="font-semibold">We couldn't load your conversations.</p>
            <button appButton variant="secondary" type="button" (click)="inbox.load()">
              Try again
            </button>
          </div>
        }
        @case ('loaded') {
          @if (inbox.conversations().length === 0) {
            <div class="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <p class="font-semibold">No conversations yet</p>
              <p class="text-fg-muted">Say hi to someone to start your first one.</p>
              <a appButton routerLink="/people">New message</a>
            </div>
          } @else if (rows().length === 0) {
            <p class="px-6 py-12 text-center text-fg-muted">
              No conversation matches “{{ query().trim() }}”
            </p>
          } @else {
            <ul>
              @for (row of rows(); track row.peerId) {
                <li>
                  <a
                    class="mx-2 flex items-center gap-3 rounded-xl py-2.5 pr-3 pl-2 transition-colors hover:bg-surface"
                    routerLinkActive="bg-selected hover:bg-selected"
                    ariaCurrentWhenActive="page"
                    [routerLink]="['/dm', row.peerId]"
                  >
                    <app-avatar
                      [name]="row.peerUsername"
                      [status]="row.online ? 'online' : 'offline'"
                    />
                    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span class="flex items-baseline justify-between gap-2">
                        <span class="truncate text-[17px] font-semibold">{{
                          row.peerUsername
                        }}</span>
                        <span
                          class="flex-none text-sm"
                          [class]="row.unreadCount ? 'font-semibold text-accent' : 'text-fg-muted'"
                        >
                          {{ row.time }}
                        </span>
                      </span>
                      <span class="flex items-center justify-between gap-2">
                        @if (row.typing) {
                          <span class="text-[15px] leading-snug text-accent italic">typing…</span>
                        } @else {
                          <span
                            class="line-clamp-2 text-[15px] leading-snug"
                            [class]="row.unreadCount ? 'text-fg' : 'text-fg-muted'"
                          >
                            {{ row.preview }}
                          </span>
                        }
                        @if (row.unreadCount) {
                          <span
                            class="grid h-[22px] min-w-[22px] flex-none place-items-center rounded-full bg-badge px-1.5 text-[13px] font-bold text-on-badge"
                            [attr.aria-label]="row.unreadCount + ' unread'"
                          >
                            {{ row.unreadCount }}
                          </span>
                        }
                      </span>
                    </span>
                  </a>
                </li>
              }
            </ul>
          }
        }
        @default {
          <ul aria-hidden="true">
            @for (row of skeletonRows; track row) {
              <li class="mx-2 flex items-center gap-3 py-2.5 pl-2">
                <span class="size-12 shrink-0 animate-pulse rounded-full bg-field"></span>
                <span class="flex flex-1 flex-col gap-2">
                  <span class="h-4 w-32 animate-pulse rounded bg-field"></span>
                  <span class="h-3 w-48 animate-pulse rounded bg-field"></span>
                </span>
              </li>
            }
          </ul>
          <p class="sr-only" role="status">Loading conversations…</p>
        }
      }
    </nav>
  `,
})
export class InboxPanel {
  protected readonly inbox = inject(InboxStore);
  private readonly auth = inject(AuthStore);
  private readonly presence = inject(PresenceStore);
  private readonly typing = inject(TypingStore);
  private readonly router = inject(Router);

  protected readonly query = signal('');
  protected readonly skeletonRows = [1, 2, 3, 4];
  protected readonly username = computed(() => this.auth.user()?.username ?? '');

  /** Conversations ready to display, filtered by the search field. */
  protected readonly rows = computed(() => {
    const me = this.auth.user()?.userId;
    const online = this.presence.online();
    const typing = this.typing.typing();
    const query = this.query().trim().toLowerCase();
    return this.inbox
      .conversations()
      .filter(({ peerUsername }) => peerUsername.toLowerCase().includes(query))
      .map((conversation) => ({
        ...conversation,
        online: online.has(conversation.peerId),
        typing: typing.has(conversation.peerId),
        time: conversationTimeLabel(new Date(conversation.lastMessage.sentAt)),
        preview: previewOf(conversation.lastMessage, me),
      }));
  });

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/sign-in');
  }
}
