import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthGateway } from '../../core/auth/auth-gateway';
import { AuthStore } from '../../core/auth/auth-store';
import { FakeAuthGateway } from '../../core/auth/testing/fake-auth-gateway';
import { RUNTIME_CONFIG } from '../../core/config/runtime-config';
import { routedElement, textOf, typeInto } from '../../testing/dom';
import { PeoplePage } from './people-page';

const USERS_URL = 'https://api.example.com/users';

function profile(userId: string, username: string) {
  return { userId, username, createdAt: '2026-12-06T12:00:00.000Z' };
}

describe('PeoplePage', () => {
  let backend: HttpTestingController;

  async function render() {
    const gateway = new FakeAuthGateway();
    gateway.user = { userId: 'me', username: 'sarah' };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        {
          provide: RUNTIME_CONFIG,
          useValue: {
            region: 'us-east-2',
            userPoolId: 'pool',
            userPoolClientId: 'client',
            apiUrl: 'https://api.example.com/',
          },
        },
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: '', component: PeoplePage }]),
      ],
    });
    await TestBed.inject(AuthStore).whenRestored();
    backend = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    return { harness, root: routedElement(harness) };
  }

  async function respond(harness: RouterTestingHarness, body: object, status = 200) {
    backend
      .expectOne(USERS_URL)
      .flush(body, { status, statusText: status === 200 ? 'OK' : 'Error' });
    await harness.fixture.whenStable();
  }

  function names(root: HTMLElement): string[] {
    return [...root.querySelectorAll('ul[aria-label="People"] li')].map((item) =>
      textOf(item as HTMLElement, '.truncate'),
    );
  }

  it('announces that people are loading', async () => {
    const { root } = await render();

    expect(textOf(root, '[role="status"]')).toBe('Loading people…');
    backend.expectOne(USERS_URL);
  });

  it('lists everyone except the signed-in user', async () => {
    const { harness, root } = await render();

    await respond(harness, [profile('1', 'alex'), profile('me', 'sarah'), profile('2', 'maya')]);

    expect(names(root)).toEqual(['alex', 'maya']);
  });

  it('filters people by name', async () => {
    const { harness, root } = await render();
    await respond(harness, [profile('1', 'alex'), profile('2', 'maya')]);

    typeInto(root, '#search', 'MA');
    await harness.fixture.whenStable();

    expect(names(root)).toEqual(['maya']);
  });

  it('explains an empty directory', async () => {
    const { harness, root } = await render();

    await respond(harness, [profile('me', 'sarah')]);

    expect(textOf(root, 'main p')).toBe("You're the first one here");
  });

  it('offers to retry when loading fails', async () => {
    const { harness, root } = await render();
    await respond(harness, { message: 'Internal server error.' }, 500);

    expect(textOf(root, '[role="alert"] p')).toBe("We couldn't load people.");

    // The retry is pending until the API answers, so the page cannot be stable yet.
    root.querySelector<HTMLButtonElement>('[role="alert"] button')?.click();
    TestBed.tick();
    await respond(harness, [profile('1', 'alex')]);

    expect(names(root)).toEqual(['alex']);
  });
});
