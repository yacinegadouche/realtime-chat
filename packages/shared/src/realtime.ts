import * as z from 'zod/mini';
import { messageSchema } from './message';

/** A user came online (first open connection) or went offline (last connection closed). */
export const presenceEventSchema = z.object({
  type: z.literal('presence'),
  userId: z.string(),
  online: z.boolean(),
});

/** A message was sent in a conversation the receiving user is part of. */
export const messageEventSchema = z.object({
  type: z.literal('message'),
  message: messageSchema,
});

/** The other person is typing in a conversation. Never stored: it only matters right now. */
export const typingEventSchema = z.object({
  type: z.literal('typing'),
  conversationId: z.string(),
  userId: z.string(),
});

/** Someone read a conversation up to `readAt`: a read receipt for the other person. */
export const readEventSchema = z.object({
  type: z.literal('read'),
  conversationId: z.string(),
  userId: z.string(),
  readAt: z.iso.datetime(),
});

/** Every event the server pushes over the WebSocket. Grows with each realtime feature. */
export const serverEventSchema = z.discriminatedUnion('type', [
  presenceEventSchema,
  messageEventSchema,
  typingEventSchema,
  readEventSchema,
]);

/** Sent by the browser over the WebSocket while its user types a message to `to`. */
export const typingActionSchema = z.object({
  action: z.literal('typing'),
  to: z.string().check(z.minLength(1)),
});

export type PresenceEvent = z.infer<typeof presenceEventSchema>;
export type MessageEvent = z.infer<typeof messageEventSchema>;
export type TypingEvent = z.infer<typeof typingEventSchema>;
export type ReadEvent = z.infer<typeof readEventSchema>;
export type TypingAction = z.infer<typeof typingActionSchema>;
export type ServerEvent = z.infer<typeof serverEventSchema>;

/** Response of GET /presence: who is online right now. */
export const onlineUsersSchema = z.object({ userIds: z.array(z.string()) });

export type OnlineUsers = z.infer<typeof onlineUsersSchema>;
