import * as z from 'zod/mini';

/** One row of a user's conversation list: who it is with, the last message, unread count. */
export const conversationSummarySchema = z.object({
  conversationId: z.string(),
  peerId: z.string(),
  peerUsername: z.string(),
  lastMessage: z.object({
    text: z.string(),
    senderId: z.string(),
    sentAt: z.iso.datetime(),
    /** The last message was a photo. */
    hasImage: z.optional(z.boolean()),
  }),
  unreadCount: z.number(),
});

/** Response of GET /conversations: most recent first. */
export const conversationListSchema = z.object({
  conversations: z.array(conversationSummarySchema),
});

export type ConversationSummary = z.infer<typeof conversationSummarySchema>;
export type ConversationList = z.infer<typeof conversationListSchema>;
