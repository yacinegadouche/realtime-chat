import { conversationTimeLabel } from './time-label';

const NOW = new Date(2026, 11, 9, 18, 0);

describe('conversationTimeLabel', () => {
  it.each([
    [new Date(2026, 11, 9, 9, 41), '9:41 AM'],
    [new Date(2026, 11, 8, 23, 59), 'Yesterday'],
    [new Date(2026, 11, 4, 12, 0), 'Friday'],
    [new Date(2026, 11, 1, 12, 0), '12/1/26'],
  ])('labels %s', (date, label) => {
    expect(conversationTimeLabel(date, NOW)).toBe(label);
  });
});
