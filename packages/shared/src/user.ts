import * as z from 'zod/mini';

/** Public profile of a user, as returned by the API. */
export const userProfileSchema = z.object({
  userId: z.string(),
  username: z.string(),
  createdAt: z.iso.datetime(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;
