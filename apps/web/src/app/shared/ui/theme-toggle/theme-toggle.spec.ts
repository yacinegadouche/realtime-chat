import { TestBed } from '@angular/core/testing';
import { ThemeToggle } from './theme-toggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('switches between dark and light mode', async () => {
    const fixture = TestBed.createComponent(ThemeToggle);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button');

    expect(button?.getAttribute('aria-label')).toBe('Switch to dark mode');

    button?.click();
    await fixture.whenStable();

    expect(button?.getAttribute('aria-label')).toBe('Switch to light mode');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });
});
