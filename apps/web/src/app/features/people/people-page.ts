import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth/auth-store';
import { PresenceStore } from '../../core/realtime/presence-store';
import { UsersApi } from '../../core/users/users-api';
import { Avatar } from '../../shared/ui/avatar/avatar';
import { Button } from '../../shared/ui/button/button';

/** Directory of everyone on realtime-chat, to start a new conversation. */
@Component({
  selector: 'app-people-page',
  imports: [Avatar, Button, DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-0 flex-1 flex-col overflow-y-auto' },
  template: `
    <div class="mx-auto flex w-full max-w-2xl flex-col">
      <header class="flex items-center px-2 pt-2 lg:hidden">
        <a
          routerLink="/"
          class="flex h-11 items-center gap-0.5 rounded-xl pr-2 text-accent hover:bg-field"
        >
          <svg
            aria-hidden="true"
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          <span class="text-[17px]">Messages</span>
        </a>
      </header>

      <h1 class="px-5 pt-1 pb-3 text-[34px] font-bold tracking-tight lg:pt-6">New message</h1>

      <div class="px-4 pb-3">
        <label for="search" class="sr-only">Search people</label>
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
            id="search"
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

      <main class="flex-1">
        @if (directory.error()) {
          <div class="flex flex-col items-center gap-3 px-6 py-16 text-center" role="alert">
            <p class="font-semibold">We couldn't load people.</p>
            <p class="text-fg-muted">Check your connection and try again.</p>
            <button appButton variant="secondary" type="button" (click)="directory.reload()">
              Try again
            </button>
          </div>
        } @else if (!directory.hasValue()) {
          <ul aria-hidden="true">
            @for (row of skeletonRows; track row) {
              <li class="flex items-center gap-3 py-2 pl-4">
                <span class="size-12 shrink-0 animate-pulse rounded-full bg-field"></span>
                <span class="flex flex-1 flex-col gap-2 border-b border-line py-3 pr-4">
                  <span class="h-4 w-36 animate-pulse rounded bg-field"></span>
                  <span class="h-3 w-24 animate-pulse rounded bg-field"></span>
                </span>
              </li>
            }
          </ul>
          <p class="sr-only" role="status">Loading people…</p>
        } @else if (people().length === 0) {
          <div class="flex flex-col items-center gap-2 px-6 py-16 text-center">
            @if (query().trim()) {
              <p class="font-semibold">No one matches “{{ query().trim() }}”</p>
              <p class="text-fg-muted">Check the spelling or try another name.</p>
            } @else {
              <p class="font-semibold">You're the first one here</p>
              <p class="text-fg-muted">People appear here as soon as they create an account.</p>
            }
          </div>
        } @else {
          <ul aria-label="People">
            @for (person of people(); track person.userId) {
              <li>
                <a
                  class="flex items-center gap-3 pl-4 transition-colors hover:bg-surface focus-visible:bg-surface"
                  [routerLink]="['/dm', person.userId]"
                >
                  <app-avatar
                    [name]="person.username"
                    [status]="person.online ? 'online' : 'offline'"
                  />
                  <span class="flex min-w-0 flex-1 flex-col gap-0.5 border-b border-line py-3 pr-4">
                    <span class="truncate text-[17px] font-semibold">{{ person.username }}</span>
                    @if (person.online) {
                      <span class="text-[15px] font-medium text-accent">Online</span>
                    } @else {
                      <span class="text-[15px] text-fg-muted">
                        Joined {{ person.createdAt | date: 'MMMM y' }}
                      </span>
                    }
                  </span>
                </a>
              </li>
            }
          </ul>
        }
      </main>
    </div>
  `,
})
export class PeoplePage {
  private readonly auth = inject(AuthStore);
  private readonly presence = inject(PresenceStore);

  protected readonly directory = inject(UsersApi).directory();
  protected readonly query = signal('');
  protected readonly skeletonRows = [1, 2, 3, 4, 5];

  /** Everyone except the signed-in user, filtered by the search field, online people first. */
  protected readonly people = computed(() => {
    const me = this.auth.user()?.userId;
    const query = this.query().trim().toLowerCase();
    const online = this.presence.online();
    return (this.directory.value() ?? [])
      .filter((person) => person.userId !== me && person.username.toLowerCase().includes(query))
      .map((person) => ({ ...person, online: online.has(person.userId) }))
      .sort((a, b) => Number(b.online) - Number(a.online));
  });
}
