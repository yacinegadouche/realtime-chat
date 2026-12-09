import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '../../shared/ui/button/button';

/** Right column on large screens while no conversation is open. */
@Component({
  selector: 'app-no-conversation',
  imports: [Button, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center' },
  template: `
    <div class="grid size-16 place-items-center rounded-full bg-field text-accent">
      <svg
        aria-hidden="true"
        width="30"
        height="30"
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
    <h2 class="text-xl font-bold">Your messages</h2>
    <p class="max-w-xs text-fg-muted">Choose a conversation, or start a new one.</p>
    <a appButton routerLink="/people">New message</a>
  `,
})
export class NoConversation {}
