import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthGateway } from '../../../core/auth/auth-gateway';
import { FakeAuthGateway } from '../../../core/auth/testing/fake-auth-gateway';
import { routedElement, submitForm, textOf, typeInto } from '../../../testing/dom';
import { SignInPage } from './sign-in-page';

@Component({ template: '' })
class Blank {}

describe('SignInPage', () => {
  let gateway: FakeAuthGateway;

  async function render(url = '/sign-in') {
    gateway = new FakeAuthGateway();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        provideRouter(
          [
            { path: '', component: Blank },
            { path: 'sign-in', component: SignInPage },
            { path: 'sign-up/confirm', component: Blank },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return { harness, root: routedElement(harness) };
  }

  async function signIn(identifier: string, password: string) {
    const { harness, root } = await render();
    typeInto(root, '#identifier', identifier);
    typeInto(root, '#password', password);
    submitForm(root);
    await harness.fixture.whenStable();
    return { harness, root };
  }

  it('asks for both fields before submitting', async () => {
    const { harness, root } = await render();

    submitForm(root);
    await harness.fixture.whenStable();

    expect(textOf(root, '#identifier-error')).toBe('Enter your username or email.');
    expect(textOf(root, '#password-error')).toBe('Enter your password.');
    expect(gateway.calls).toEqual([]);
  });

  it('opens the app after a successful sign-in', async () => {
    await signIn('sarah', 'correct horse 42');

    expect(gateway.calls).toContain('signIn:sarah:correct horse 42');
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('shows a clear message when the credentials are wrong', async () => {
    const error = new Error();
    error.name = 'NotAuthorizedException';
    const { harness, root } = await render();
    gateway.error = error;

    typeInto(root, '#identifier', 'sarah');
    typeInto(root, '#password', 'wrong password 1');
    submitForm(root);
    await harness.fixture.whenStable();

    expect(textOf(root, '[role="alert"]')).toBe('Incorrect username or password.');
  });

  it('sends unconfirmed accounts to the verification page', async () => {
    gateway = new FakeAuthGateway();
    const { harness, root } = await render();
    gateway.signInResult = 'confirmation-required';

    typeInto(root, '#identifier', 'sarah');
    typeInto(root, '#password', 'correct horse 42');
    submitForm(root);
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/sign-up/confirm?username=sarah');
  });

  it('confirms that the email was verified', async () => {
    const { root } = await render('/sign-in?confirmed=true');

    expect(textOf(root, '[role="status"]')).toBe('Your email is verified. Sign in to continue.');
  });
});
