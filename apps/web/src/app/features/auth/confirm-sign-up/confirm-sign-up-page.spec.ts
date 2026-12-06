import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthGateway } from '../../../core/auth/auth-gateway';
import { FakeAuthGateway } from '../../../core/auth/testing/fake-auth-gateway';
import { routedElement, submitForm, textOf, typeInto } from '../../../testing/dom';
import { ConfirmSignUpPage } from './confirm-sign-up-page';

@Component({ template: '' })
class Blank {}

describe('ConfirmSignUpPage', () => {
  let gateway: FakeAuthGateway;

  async function render(url = '/sign-up/confirm?username=sarah') {
    gateway = new FakeAuthGateway();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        provideRouter(
          [
            { path: '', component: Blank },
            { path: 'sign-in', component: Blank },
            { path: 'sign-up/confirm', component: ConfirmSignUpPage },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return { harness, root: routedElement(harness) };
  }

  async function confirm(code: string) {
    const rendered = await render();
    typeInto(rendered.root, '#code', code);
    submitForm(rendered.root);
    await rendered.harness.fixture.whenStable();
    return rendered;
  }

  it('signs the user in once the code is accepted', async () => {
    await confirm('123456');

    expect(gateway.calls).toEqual(['confirmSignUp:sarah:123456']);
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('asks for a regular sign-in when automatic sign-in is not possible', async () => {
    const { harness, root } = await render();
    gateway.confirmResult = 'sign-in-required';

    typeInto(root, '#code', '123456');
    submitForm(root);
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/sign-in?confirmed=true');
  });

  it('rejects a code that is not six digits', async () => {
    const { root } = await confirm('12ab');

    expect(textOf(root, '#code-error')).toBe('Enter the 6-digit code from the email.');
    expect(gateway.calls).toEqual([]);
  });

  it('sends a new code on request', async () => {
    const { harness, root } = await render();

    root.querySelector<HTMLButtonElement>('button[type="button"]')?.click();
    await harness.fixture.whenStable();

    expect(gateway.calls).toEqual(['resendSignUpCode:sarah']);
    expect(textOf(root, '[role="status"]')).toBe('A new code is on its way.');
  });

  it('explains what to do without a username', async () => {
    const { root } = await render('/sign-up/confirm');

    expect(textOf(root, 'h1')).toBe('Verification link incomplete');
  });
});
