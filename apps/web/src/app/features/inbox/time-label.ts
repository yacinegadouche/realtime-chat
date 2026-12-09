const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Short time of a conversation's last message, as messaging apps show it: the time today,
 * "Yesterday", the weekday within a week, then the date.
 */
export function conversationTimeLabel(date: Date, now: Date = new Date()): string {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const time = date.getTime();
  if (time >= startOfToday) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  if (time >= startOfToday - DAY_MS) {
    return 'Yesterday';
  }
  if (time >= startOfToday - 6 * DAY_MS) {
    return date.toLocaleDateString('en-US', { weekday: 'long' });
  }
  return date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' });
}
