import { TestBed } from '@angular/core/testing';
import { AuthGateway } from './auth-gateway';
import { AuthStore } from './auth-store';
import { FakeAuthGateway } from './testing/fake-auth-gateway';

describe('AuthStore', () => {
  let gateway: FakeAuthGateway;

  function createStore(): AuthStore {
    TestBed.configureTestingModule({ providers: [{ provide: AuthGateway, useValue: gateway }] });
    return TestBed.inject(AuthStore);
  }

  beforeEach(() => {
    gateway = new FakeAuthGateway();
  });

  it('restores the session of a returning user', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    const store = createStore();

    await store.whenRestored();

    expect(store.user()?.username).toBe('sarah');
    expect(store.isSignedIn()).toBe(true);
  });

  it('starts signed out without a saved session', async () => {
    const store = createStore();

    await store.whenRestored();

    expect(store.isSignedIn()).toBe(false);
  });

  it('loads the user after signing in', async () => {
    const store = createStore();

    await expect(store.signIn('sarah', 'secret')).resolves.toBe('signed-in');

    expect(store.user()?.username).toBe('sarah');
  });

  it('stays signed out when the account still needs confirmation', async () => {
    gateway.signInResult = 'confirmation-required';
    const store = createStore();

    await expect(store.signIn('sarah', 'secret')).resolves.toBe('confirmation-required');

    expect(store.isSignedIn()).toBe(false);
  });

  it('clears the user after signing out', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };
    const store = createStore();
    await store.whenRestored();

    await store.signOut();

    expect(store.isSignedIn()).toBe(false);
  });
});
