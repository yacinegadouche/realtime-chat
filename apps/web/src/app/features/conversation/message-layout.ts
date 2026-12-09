import type { ConversationMessage } from './conversation-store';

/** A pause longer than this starts a new group, with a timestamp above it. */
const TIMESTAMP_GAP_MS = 60 * 60 * 1000;

export interface MessageRow {
  message: ConversationMessage;
  mine: boolean;
  /** First and last bubble of a run of messages from the same person. */
  first: boolean;
  last: boolean;
  /** Label of the timestamp shown above this message, if any. */
  timestamp: string | null;
}

/**
 * Turns messages into rows ready to display, the way iMessage does: consecutive messages
 * from the same person are grouped, and a timestamp marks each new conversation burst.
 */
export function layoutMessages(
  messages: readonly ConversationMessage[],
  me: string | undefined,
  now: Date = new Date(),
): MessageRow[] {
  return messages.map((message, index) => {
    const previous = index > 0 ? messages[index - 1] : undefined;
    const next = index < messages.length - 1 ? messages[index + 1] : undefined;
    const timestamp =
      !previous || gapBetween(previous, message) > TIMESTAMP_GAP_MS
        ? timestampLabel(new Date(message.sentAt), now)
        : null;
    const nextStartsGroup =
      next?.senderId !== message.senderId || gapBetween(message, next) > TIMESTAMP_GAP_MS;
    return {
      message,
      mine: message.senderId === me,
      first: previous?.senderId !== message.senderId || timestamp !== null,
      last: nextStartsGroup,
      timestamp,
    };
  });
}

// Full class names: Tailwind only generates classes it can find written out in the code.
const SHAPES = {
  mine: {
    first: 'rounded-[18px] rounded-br-[5px]',
    middle: 'rounded-[18px] rounded-r-[5px]',
    last: 'rounded-[18px] rounded-tr-[5px]',
  },
  theirs: {
    first: 'rounded-[18px] rounded-bl-[5px]',
    middle: 'rounded-[18px] rounded-l-[5px]',
    last: 'rounded-[18px] rounded-tl-[5px]',
  },
} as const;

/** Rounded corners of a bubble: the corners facing the rest of its group stay tight. */
export function bubbleShape({ mine, first, last }: MessageRow): string {
  if (first && last) {
    return 'rounded-[18px]';
  }
  const shapes = mine ? SHAPES.mine : SHAPES.theirs;
  if (first) {
    return shapes.first;
  }
  return last ? shapes.last : shapes.middle;
}

export function timestampLabel(date: Date, now: Date): string {
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, now)) {
    return `Today ${time}`;
  }
  if (sameDay(date, yesterday)) {
    return `Yesterday ${time}`;
  }
  const day = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${day}, ${time}`;
}

function gapBetween(earlier: ConversationMessage, later: ConversationMessage): number {
  return new Date(later.sentAt).getTime() - new Date(earlier.sentAt).getTime();
}

function sameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}
