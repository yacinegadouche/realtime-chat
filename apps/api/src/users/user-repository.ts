import type { UserProfile } from '@realtime-chat/shared';

export interface SaveResult {
  profile: UserProfile;
  created: boolean;
}

/** Persistence boundary for user profiles, faked in handler tests. */
export interface UserRepository {
  /** Stores the profile unless the user already has one, and returns the stored profile. */
  saveIfAbsent(profile: UserProfile): Promise<SaveResult>;
  /** Lists every user, sorted by username. */
  list(): Promise<UserProfile[]>;
}
