import * as z from 'zod/mini';

/** A user came online (first open connection) or went offline (last connection closed). */
export const presenceEventSchema = z.object({
  type: z.literal('presence'),
  userId: z.string(),
  online: z.boolean(),
});

/** Every event the server pushes over the WebSocket. Grows with each realtime feature. */
export const serverEventSchema = z.discriminatedUnion('type', [presenceEventSchema]);

export type PresenceEvent = z.infer<typeof presenceEventSchema>;
export type ServerEvent = z.infer<typeof serverEventSchema>;

/** Response of GET /presence: who is online right now. */
export const onlineUsersSchema = z.object({ userIds: z.array(z.string()) });

export type OnlineUsers = z.infer<typeof onlineUsersSchema>;
