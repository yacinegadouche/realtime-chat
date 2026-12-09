import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MESSAGE_MAX_LENGTH } from '@realtime-chat/shared';
import { AuthStore } from '../../core/auth/auth-store';
import { InboxStore } from '../../core/conversations/inbox-store';
import { PresenceStore } from '../../core/realtime/presence-store';
import { TypingStore } from '../../core/realtime/typing-store';
import { RUNTIME_CONFIG } from '../../core/config/runtime-config';
import {
  IMAGE_PROCESSOR,
  PhotoError,
  type PreparedPhoto,
} from '../../core/uploads/image-processor';
import { UsersApi } from '../../core/users/users-api';
import { Avatar } from '../../shared/ui/avatar/avatar';
import { Button } from '../../shared/ui/button/button';
import { conversationTimeLabel } from '../inbox/time-label';
import { type ConversationMessage, ConversationStore } from './conversation-store';
import { type MessageRow, bubbleShape, layoutMessages } from './message-layout';

/** A direct conversation with one person, styled after iMessage. */
@Component({
  selector: 'app-conversation-page',
  imports: [Avatar, Button, RouterLink],
  providers: [ConversationStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <div class="flex min-h-0 flex-1 flex-col">
      <header
        class="flex flex-none items-center gap-2 border-b border-line bg-surface px-2 py-2 lg:px-5 lg:py-3"
      >
        <a
          routerLink="/"
          class="flex h-11 w-[108px] flex-none items-center gap-0.5 rounded-xl pr-2 text-accent hover:bg-field lg:hidden"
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
        <div class="flex min-w-0 flex-1 flex-col items-center gap-0.5 lg:flex-row lg:gap-3">
          @if (peer(); as peer) {
            <app-avatar [name]="peer.username" [status]="peerStatus()" size="sm" />
            <div class="flex min-w-0 flex-col items-center lg:items-start">
              <h1 class="max-w-full truncate text-xs font-semibold lg:text-base">
                {{ peer.username }}
              </h1>
              <span
                class="hidden text-xs lg:block"
                [class]="peerStatus() === 'online' ? 'text-accent' : 'text-fg-muted'"
              >
                {{ peerStatus() === 'online' ? 'Online' : 'Offline' }}
              </span>
            </div>
          } @else if (!notFound()) {
            <span class="size-9 animate-pulse rounded-full bg-field"></span>
            <span class="h-3 w-16 animate-pulse rounded bg-field"></span>
          }
        </div>
        <span class="w-[108px] flex-none lg:hidden" aria-hidden="true"></span>
      </header>

      @if (notFound()) {
        <main class="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <h1 class="text-xl font-bold">Conversation not found</h1>
          <p class="text-fg-muted">This person is not on realtime-chat.</p>
          <a appButton variant="secondary" routerLink="/">Back to people</a>
        </main>
      } @else {
        <section
          #scroller
          role="log"
          [attr.aria-label]="'Messages with ' + (peer()?.username ?? '')"
          class="flex flex-1 flex-col gap-[3px] overflow-y-auto px-3.5 py-2"
        >
          <div class="mt-auto"></div>
          @switch (store.status()) {
            @case ('loading') {
              <p class="py-8 text-center text-sm text-fg-muted" role="status">Loading messages…</p>
            }
            @case ('error') {
              <div class="flex flex-col items-center gap-3 py-8 text-center" role="alert">
                <p class="font-semibold">We couldn't load this conversation.</p>
                <button appButton variant="secondary" type="button" (click)="store.load()">
                  Try again
                </button>
              </div>
            }
            @case ('loaded') {
              @if (rows().length === 0) {
                <p class="py-8 text-center text-fg-muted">Say hi to {{ peer()?.username }} 👋</p>
              }
            }
          }
          @for (row of rows(); track row.message.clientId) {
            @if (row.timestamp) {
              <p class="mt-3 mb-1 text-center text-xs font-semibold text-fg-muted">
                {{ row.timestamp }}
              </p>
            }
            <div class="flex flex-col gap-[3px]" [class]="rowClasses(row, $first)">
              @if (row.message.image; as image) {
                <a
                  class="block w-60 overflow-hidden rounded-[18px] bg-field sm:w-72"
                  target="_blank"
                  rel="noopener"
                  [class.opacity-60]="row.message.status === 'sending'"
                  [href]="imageUrl(row.message)"
                >
                  <img
                    class="block h-auto max-h-80 w-full object-cover"
                    loading="lazy"
                    decoding="async"
                    [src]="imageUrl(row.message)"
                    [width]="image.width"
                    [height]="image.height"
                    [alt]="row.mine ? 'Photo you sent' : 'Photo from ' + (peer()?.username ?? '')"
                  />
                </a>
              }
              @if (row.message.text) {
                <p [class]="bubbleClasses(row)">{{ row.message.text }}</p>
              }
            </div>
            @if (receipt(); as receipt) {
              @if (receipt.clientId === row.message.clientId) {
                <p class="mt-0.5 px-1 text-right text-[11px] text-fg-muted">
                  @if (receipt.read) {
                    <span class="font-semibold">Read</span> {{ receipt.time }}
                  } @else {
                    Delivered
                  }
                </p>
              }
            }
            @if (row.message.status === 'failed') {
              <button
                type="button"
                class="self-end px-1 text-xs font-medium text-danger hover:underline"
                (click)="store.retry(row.message.clientId)"
              >
                Not delivered. Tap to try again.
              </button>
            }
          }
          @if (peerTyping()) {
            <div class="mt-2.5 flex">
              <span
                class="flex items-center gap-1 rounded-[18px] bg-bubble-in px-3.5 py-3 text-fg-muted"
                aria-hidden="true"
              >
                <span
                  class="size-[7px] animate-bounce rounded-full bg-current motion-reduce:animate-none"
                ></span>
                <span
                  class="size-[7px] animate-bounce rounded-full bg-current [animation-delay:150ms] motion-reduce:animate-none"
                ></span>
                <span
                  class="size-[7px] animate-bounce rounded-full bg-current [animation-delay:300ms] motion-reduce:animate-none"
                ></span>
              </span>
              <span class="sr-only">{{ peer()?.username }} is typing</span>
            </div>
          }
        </section>

        @if (photoError()) {
          <p class="border-t border-line bg-surface px-4 pt-2 text-sm text-danger" role="alert">
            {{ photoError() }}
          </p>
        }
        <form
          class="flex flex-none items-center gap-2 border-t border-line bg-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          (submit)="send($event)"
        >
          <button
            type="button"
            aria-label="Send a photo"
            title="Send a photo"
            class="grid size-10 flex-none place-items-center rounded-full bg-field text-fg-muted transition-colors hover:text-fg"
            (click)="photoInput.click()"
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <input
            #photoInput
            type="file"
            class="hidden"
            accept="image/jpeg,image/png,image/webp,image/gif"
            (change)="onPhotoPicked(photoInput)"
          />
          <label for="composer" class="sr-only">Message {{ peer()?.username }}</label>
          <span
            class="flex h-10 min-w-0 flex-1 items-center rounded-full border border-field-line bg-canvas pr-1 pl-4 focus-within:border-accent"
          >
            <input
              #composer
              id="composer"
              type="text"
              placeholder="Message"
              autocomplete="off"
              enterkeyhint="send"
              class="min-w-0 flex-1 bg-transparent text-[17px] text-fg outline-none placeholder:text-fg-muted"
              [maxLength]="maxLength"
              [value]="draft()"
              (input)="onInput(composer.value)"
            />
            <button
              type="submit"
              aria-label="Send message"
              class="grid size-8 flex-none place-items-center rounded-full bg-primary text-on-primary transition-opacity"
              [class.opacity-40]="!canSend()"
              [attr.aria-disabled]="!canSend()"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </button>
          </span>
        </form>
      }
    </div>
  `,
})
export class ConversationPage {
  /** Read from the :userId route parameter. */
  readonly userId = input.required<string>();

  protected readonly store = inject(ConversationStore);
  private readonly auth = inject(AuthStore);
  private readonly inbox = inject(InboxStore);
  private readonly presence = inject(PresenceStore);
  private readonly typing = inject(TypingStore);
  private readonly directory = inject(UsersApi).directory();
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly composer = viewChild<ElementRef<HTMLInputElement>>('composer');

  protected readonly maxLength = MESSAGE_MAX_LENGTH;
  protected readonly photoError = signal<string | null>(null);
  private readonly processImage = inject(IMAGE_PROCESSOR);
  private readonly mediaUrl = inject(RUNTIME_CONFIG).mediaUrl;
  protected readonly draft = signal('');
  protected readonly canSend = computed(() => this.draft().trim().length > 0);

  protected readonly peer = computed(() =>
    this.directory.value()?.find((user) => user.userId === this.userId()),
  );
  protected readonly notFound = computed(
    () =>
      this.userId() === this.auth.user()?.userId ||
      (this.directory.hasValue() && this.peer() === undefined),
  );
  protected readonly peerStatus = computed(() =>
    this.presence.online().has(this.userId()) ? 'online' : 'offline',
  );
  /**
   * Receipt under the user's last message while it is the latest of the conversation, the way
   * iMessage shows it: "Delivered", then "Read" with the time once the other person has seen it.
   */
  protected readonly receipt = computed(() => {
    const last = this.store.messages().at(-1);
    const me = this.auth.user()?.userId;
    if (!last || last.senderId !== me || last.status !== 'sent') {
      return null;
    }
    const readAt = this.store.peerReadAt();
    return readAt && readAt >= last.sentAt
      ? { clientId: last.clientId, read: true, time: conversationTimeLabel(new Date(readAt)) }
      : { clientId: last.clientId, read: false, time: '' };
  });
  protected readonly peerTyping = computed(() => this.typing.typing().has(this.userId()));
  protected readonly rows = computed(() =>
    layoutMessages(this.store.messages(), this.auth.user()?.userId),
  );

  constructor() {
    effect((onCleanup) => {
      const userId = this.userId();
      untracked(() => {
        this.store.open(userId);
        this.inbox.open(userId);
      });
      onCleanup(() => {
        this.inbox.close(userId);
      });
    });
    // Keep the latest message in view whenever the list changes.
    afterRenderEffect(() => {
      this.rows();
      this.peerTyping();
      const element = this.scroller()?.nativeElement;
      if (element) {
        element.scrollTop = element.scrollHeight;
      }
    });
  }

  protected send(event: SubmitEvent): void {
    event.preventDefault();
    const text = this.draft().trim();
    if (!text) {
      return;
    }
    this.draft.set('');
    this.typing.sent(this.userId());
    const composer = this.composer()?.nativeElement;
    if (composer) {
      // Sent before Angular rendered the typed text, the [value] binding would see no change.
      composer.value = '';
      composer.focus();
    }
    void this.store.send(text);
  }

  protected onInput(value: string): void {
    this.draft.set(value);
    if (value.trim()) {
      this.typing.notify(this.userId());
    }
  }

  protected async onPhotoPicked(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    // Picking the same photo again must fire another change event.
    input.value = '';
    if (!file) {
      return;
    }
    this.photoError.set(null);
    let photo: PreparedPhoto;
    try {
      photo = await this.processImage(file);
    } catch (error) {
      this.photoError.set(
        error instanceof PhotoError ? error.message : 'This photo could not be sent.',
      );
      return;
    }
    // Whatever was typed becomes the caption.
    const caption = this.draft().trim();
    this.draft.set('');
    this.typing.sent(this.userId());
    const composer = this.composer()?.nativeElement;
    if (composer) {
      composer.value = '';
    }
    await this.store.sendPhoto(photo, caption);
  }

  protected imageUrl(message: ConversationMessage): string {
    return message.localImageUrl ?? `${this.mediaUrl}${message.image?.key ?? ''}`;
  }

  protected rowClasses(row: MessageRow, isFirstRow: boolean): string {
    const alignment = row.mine ? 'items-end' : 'items-start';
    return row.first && !isFirstRow && !row.timestamp ? `${alignment} mt-2.5` : alignment;
  }

  protected bubbleClasses(row: MessageRow): string {
    const colors = row.mine ? 'bg-primary text-on-primary' : 'bg-bubble-in text-fg';
    const pending = row.message.status === 'sending' ? 'opacity-60' : '';
    return `max-w-[78%] px-[13px] lg:max-w-[60%] py-2 text-base leading-snug break-words whitespace-pre-wrap ${colors} ${bubbleShape(row)} ${pending}`;
  }
}
