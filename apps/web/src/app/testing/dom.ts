import type { RouterTestingHarness } from '@angular/router/testing';

/** Small helpers to drive rendered components like a user would. */
export function typeInto(root: HTMLElement, selector: string, value: string): void {
  const input = root.querySelector<HTMLInputElement>(selector);
  if (!input) {
    throw new Error(`No input matches ${selector}`);
  }
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

export function submitForm(root: HTMLElement): void {
  const button = root.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!button) {
    throw new Error('No submit button');
  }
  button.click();
}

export function textOf(root: HTMLElement, selector: string): string {
  return root.querySelector(selector)?.textContent.trim() ?? '';
}

export function routedElement(harness: RouterTestingHarness): HTMLElement {
  const element = harness.routeNativeElement;
  if (!element) {
    throw new Error('No component is displayed by the router');
  }
  return element;
}
