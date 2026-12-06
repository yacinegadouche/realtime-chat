import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthGateway } from '../../../core/auth/auth-gateway';
import { FakeAuthGateway } from '../../../core/auth/testing/fake-auth-gateway';
import { routedElement, submitForm, textOf, typeInto } from '../../../testing/dom';
import { SignUpPage } from './sign-up-page';

@Component({ template: '' })
class Blank {}

describe('SignUpPage', () => {
  let gateway: FakeAuthGateway;

  async function render() {
    gateway = new FakeAuthGateway();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        provideRouter([
          { path: 'sign-up', component: SignUpPage },
          { path: 'sign-up/confirm', component: Blank },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/sign-up');
    return { harness, root: routedElement(harness) };
  }

  it('explains what is wrong with each field', async () => {
    const { harness, root } = await render();

    typeInto(root, '#username', 'a!');
    typeInto(root, '#email', 'not-an-email');
    typeInto(root, '#password', 'short');
    submitForm(root);
    await harness.fixture.whenStable();

    expect(textOf(root, '#username-error')).toBe('Use at least 3 characters.');
    expect(textOf(root, '#email-error')).toBe('Enter a valid email address.');
    expect(textOf(root, '#password-error')).toBe('Use at least 10 characters.');
    expect(gateway.calls).toEqual([]);
  });

  it('creates the account and asks for the verification code', async () => {
    const { harness, root } = await render();

    typeInto(root, '#username', 'sarah_chen');
    typeInto(root, '#email', ' Sarah@Example.com ');
    typeInto(root, '#password', 'correct horse 42');
    submitForm(root);
    await harness.fixture.whenStable();

    expect(gateway.calls).toEqual(['signUp:sarah_chen']);
    expect(TestBed.inject(Router).url).toBe('/sign-up/confirm?username=sarah_chen');
  });

  it('reports a username that is already taken', async () => {
    const { harness, root } = await render();
    const error = new Error();
    error.name = 'UsernameExistsException';
    gateway.error = error;

    typeInto(root, '#username', 'sarah_chen');
    typeInto(root, '#email', 'sarah@example.com');
    typeInto(root, '#password', 'correct horse 42');
    submitForm(root);
    await harness.fixture.whenStable();

    expect(textOf(root, '[role="alert"]')).toBe('This username is already taken.');
  });
});
