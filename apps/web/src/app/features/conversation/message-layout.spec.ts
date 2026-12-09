import type { ConversationMessage } from './conversation-store';
import { bubbleShape, layoutMessages, timestampLabel } from './message-layout';

const NOW = new Date(2026, 11, 6, 18, 0);

function message(senderId: string, hours: number, minutes: number): ConversationMessage {
  const sentAt = new Date(2026, 11, 6, hours, minutes).toISOString();
  return {
    messageId: `${senderId}-${sentAt}`,
    conversationId: 'DM#alex#me',
    senderId,
    text: 'text',
    sentAt,
    clientId: `${senderId}-${sentAt}`,
    status: 'sent',
  };
}

describe('layoutMessages', () => {
  it('groups consecutive messages from the same person', () => {
    const rows = layoutMessages(
      [message('alex', 9, 0), message('alex', 9, 1), message('me', 9, 2), message('alex', 9, 3)],
      'me',
      NOW,
    );

    expect(rows.map(({ mine, first, last }) => [mine, first, last])).toEqual([
      [false, true, false],
      [false, false, true],
      [true, true, true],
      [false, true, true],
    ]);
  });

  it('shows a timestamp at the start and after a long pause', () => {
    const rows = layoutMessages(
      [message('alex', 9, 0), message('alex', 9, 30), message('alex', 11, 0)],
      'me',
      NOW,
    );

    expect(rows.map(({ timestamp }) => timestamp)).toEqual([
      'Today 9:00 AM',
      null,
      'Today 11:00 AM',
    ]);
    expect(rows[1]?.last).toBe(true);
    expect(rows[2]?.first).toBe(true);
  });
});

describe('bubbleShape', () => {
  it('tightens the corners that face the rest of the group', () => {
    const row = { message: message('me', 9, 0), mine: true, timestamp: null };

    expect(bubbleShape({ ...row, first: true, last: true })).toBe('rounded-[18px]');
    expect(bubbleShape({ ...row, first: true, last: false })).toBe(
      'rounded-[18px] rounded-br-[5px]',
    );
    expect(bubbleShape({ ...row, first: false, last: false })).toBe(
      'rounded-[18px] rounded-r-[5px]',
    );
    expect(bubbleShape({ ...row, mine: false, first: false, last: true })).toBe(
      'rounded-[18px] rounded-tl-[5px]',
    );
  });
});

describe('timestampLabel', () => {
  it.each([
    [new Date(2026, 11, 6, 9, 41), 'Today 9:41 AM'],
    [new Date(2026, 11, 5, 21, 5), 'Yesterday 9:05 PM'],
    [new Date(2026, 10, 28, 14, 0), 'Nov 28, 2:00 PM'],
  ])('labels %s', (date, label) => {
    expect(timestampLabel(date, NOW)).toBe(label);
  });
});
