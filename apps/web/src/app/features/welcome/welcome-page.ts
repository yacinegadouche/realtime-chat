import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Avatar } from '../../shared/ui/avatar/avatar';
import { ThemeToggle } from '../../shared/ui/theme-toggle/theme-toggle';

@Component({
  selector: 'app-welcome-page',
  imports: [Avatar, ThemeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative grid min-h-dvh place-items-center px-4 py-16">
      <div class="absolute top-3 right-3">
        <app-theme-toggle />
      </div>

      <main class="flex max-w-md flex-col items-center gap-6 text-center">
        <div
          class="grid size-20 place-items-center rounded-3xl bg-primary text-on-primary shadow-lg"
          aria-hidden="true"
        >
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.6-4.6A8.4 8.4 0 1 1 21 11.5z"
            />
          </svg>
        </div>

        <div class="flex flex-col gap-3">
          <h1 class="text-4xl font-bold tracking-tight sm:text-5xl">realtime-chat</h1>
          <p class="text-lg text-fg-muted">
            Direct messages, presence, typing indicators and read receipts, all in real time.
          </p>
        </div>

        <ul class="flex gap-3" aria-label="People online">
          <li>
            <app-avatar name="Sarah Chen" status="online" />
          </li>
          <li>
            <app-avatar name="Karim Benali" status="away" />
          </li>
          <li>
            <app-avatar name="Léa Martin" status="online" />
          </li>
          <li>
            <app-avatar name="Thomas Nguyen" status="offline" />
          </li>
        </ul>

        <p
          class="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg-muted"
        >
          <span class="size-2 rounded-full bg-brand" aria-hidden="true"></span>
          In development
        </p>
      </main>
    </div>
  `,
})
export class WelcomePage {}
