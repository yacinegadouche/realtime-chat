import { TestBed } from '@angular/core/testing';
import { AuthGateway } from '../auth/auth-gateway';
import { AuthStore } from '../auth/auth-store';
import { FakeAuthGateway } from '../auth/testing/fake-auth-gateway';
import { ProfileRegistration } from './profile-registration';
import { UsersApi } from './users-api';

describe('ProfileRegistration', () => {
  let gateway: FakeAuthGateway;
  let registerProfile: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    gateway = new FakeAuthGateway();
    registerProfile = vi.fn(() => Promise.resolve());
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        { provide: UsersApi, useValue: { registerProfile } },
      ],
    });
  });

  async function start(): Promise<AuthStore> {
    TestBed.inject(ProfileRegistration);
    const auth = TestBed.inject(AuthStore);
    await auth.whenRestored();
    TestBed.tick();
    return auth;
  }

  it('registers a returning user once', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };

    await start();
    TestBed.tick();

    expect(registerProfile).toHaveBeenCalledTimes(1);
  });

  it('waits until someone signs in', async () => {
    const auth = await start();

    expect(registerProfile).not.toHaveBeenCalled();

    await auth.signIn('sarah', 'correct horse 42');
    TestBed.tick();

    expect(registerProfile).toHaveBeenCalledTimes(1);
  });
});
