import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthGateway } from './auth-gateway';
import { authGuard, guestGuard } from './auth-guards';
import { FakeAuthGateway } from './testing/fake-auth-gateway';

@Component({ template: '' })
class Blank {}

describe('auth guards', () => {
  let gateway: FakeAuthGateway;

  beforeEach(() => {
    gateway = new FakeAuthGateway();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        provideRouter([
          { path: '', pathMatch: 'full', component: Blank, canActivate: [authGuard] },
          { path: 'sign-in', component: Blank, canActivate: [guestGuard] },
        ]),
      ],
    });
  });

  async function navigate(url: string): Promise<string> {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return TestBed.inject(Router).url;
  }

  it('sends signed-out visitors to the sign-in page', async () => {
    expect(await navigate('/')).toBe('/sign-in');
  });

  it('lets signed-in users reach protected pages', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };

    expect(await navigate('/')).toBe('/');
  });

  it('sends signed-in users away from the sign-in page', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };

    expect(await navigate('/sign-in')).toBe('/');
  });

  it('lets visitors reach the sign-in page', async () => {
    expect(await navigate('/sign-in')).toBe('/sign-in');
  });
});
