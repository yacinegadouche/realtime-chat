import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { PresenceStatus } from '@realtime-chat/shared';

export type AvatarSize = 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'size-9 text-sm',
  md: 'size-12 text-base',
  lg: 'size-16 text-xl',
};

const DOT_SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'size-3 border-2',
  md: 'size-3.5 border-[3px]',
  lg: 'size-4 border-[3px]',
};

const TONES = [
  'bg-mint text-forest',
  'bg-stone text-forest',
  'bg-primary text-on-primary',
  'bg-sage text-on-primary',
] as const;

const STATUS_CLASSES: Record<PresenceStatus, string> = {
  online: 'bg-brand',
  away: 'bg-away',
  offline: 'bg-offline',
};

const STATUS_LABELS: Record<PresenceStatus, string> = {
  online: 'Online',
  away: 'Away',
  offline: 'Offline',
};

export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1] ?? '') : '';
  const initials = last ? `${first.charAt(0)}${last.charAt(0)}` : first.slice(0, 2);
  return initials.toUpperCase();
}

function toneOf(name: string): string {
  let hash = 0;
  for (const character of name) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return TONES[hash % TONES.length] ?? TONES[0];
}

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative inline-flex shrink-0' },
  template: `
    <span
      role="img"
      [attr.aria-label]="label()"
      class="grid place-items-center rounded-full font-semibold select-none"
      [class]="imageClasses()"
    >
      <span aria-hidden="true">{{ initials() }}</span>
    </span>
    @if (status()) {
      <span
        aria-hidden="true"
        class="absolute -right-px -bottom-px rounded-full border-canvas"
        [class]="dotClasses()"
      ></span>
    }
  `,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly status = input<PresenceStatus | null>(null);
  readonly size = input<AvatarSize>('md');

  protected readonly initials = computed(() => initialsOf(this.name()));
  protected readonly imageClasses = computed(
    () => `${SIZE_CLASSES[this.size()]} ${toneOf(this.name())}`,
  );
  protected readonly dotClasses = computed(() => {
    const status = this.status();
    return status ? `${DOT_SIZE_CLASSES[this.size()]} ${STATUS_CLASSES[status]}` : '';
  });
  protected readonly label = computed(() => {
    const status = this.status();
    return status ? `${this.name()}, ${STATUS_LABELS[status]}` : this.name();
  });
}
