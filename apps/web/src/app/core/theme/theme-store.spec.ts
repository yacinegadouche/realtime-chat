import { TestBed } from '@angular/core/testing';
import { ThemeStore } from './theme-store';

const STORAGE_KEY = 'realtime-chat.theme';

function fakeColorSchemeQuery(prefersDark: boolean) {
  let listener: ((event: MediaQueryListEvent) => void) | undefined;
  const query = {
    matches: prefersDark,
    addEventListener: (_type: string, callback: (event: MediaQueryListEvent) => void) => {
      listener = callback;
    },
  };
  vi.spyOn(window, 'matchMedia').mockReturnValue(query as unknown as MediaQueryList);

  return {
    changeTo(dark: boolean) {
      listener?.({ matches: dark } as MediaQueryListEvent);
    },
  };
}

describe('ThemeStore', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('follows the system theme by default', () => {
    fakeColorSchemeQuery(true);

    const store = TestBed.inject(ThemeStore);

    expect(store.preference()).toBe('system');
    expect(store.theme()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('reacts when the system theme changes', () => {
    const system = fakeColorSchemeQuery(false);
    const store = TestBed.inject(ThemeStore);

    system.changeTo(true);

    expect(store.theme()).toBe('dark');
  });

  it('toggles to the opposite theme and remembers the choice', () => {
    fakeColorSchemeQuery(false);
    const store = TestBed.inject(ThemeStore);

    store.toggle();
    TestBed.tick();

    expect(store.theme()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark');
  });

  it('restores a stored preference over the system theme', () => {
    localStorage.setItem(STORAGE_KEY, 'light');
    fakeColorSchemeQuery(true);

    const store = TestBed.inject(ThemeStore);

    expect(store.theme()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('forgets the stored choice when going back to the system theme', () => {
    localStorage.setItem(STORAGE_KEY, 'dark');
    fakeColorSchemeQuery(false);
    const store = TestBed.inject(ThemeStore);

    store.setPreference('system');
    TestBed.tick();

    expect(store.theme()).toBe('light');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });
});
