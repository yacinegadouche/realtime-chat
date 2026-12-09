import type { UserProfile } from '@realtime-chat/shared';
import type { SaveResult, UserRepository } from '../user-repository';

/** In-memory stand-in for the user table, for tests. */
export class InMemoryUserRepository implements UserRepository {
  private readonly profiles = new Map<string, UserProfile>();

  saveIfAbsent(profile: UserProfile): Promise<SaveResult> {
    const existing = this.profiles.get(profile.userId);
    if (existing) {
      return Promise.resolve({ profile: existing, created: false });
    }
    this.profiles.set(profile.userId, profile);
    return Promise.resolve({ profile, created: true });
  }

  get(userId: string): Promise<UserProfile | null> {
    return Promise.resolve(this.profiles.get(userId) ?? null);
  }

  list(): Promise<UserProfile[]> {
    return Promise.resolve(
      [...this.profiles.values()].sort((a, b) => a.username.localeCompare(b.username)),
    );
  }
}
