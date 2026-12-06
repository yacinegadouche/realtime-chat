import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Logo } from '../../shared/ui/logo/logo';
import { ThemeToggle } from '../../shared/ui/theme-toggle/theme-toggle';

/** Shell of the sign-in and sign-up pages: full screen on phones, a centered card on larger screens. */
@Component({
  selector: 'app-auth-layout',
  imports: [Logo, RouterOutlet, ThemeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="relative flex min-h-dvh flex-col items-center px-5 py-16 sm:justify-center sm:bg-surface"
    >
      <div class="absolute top-3 right-3">
        <app-theme-toggle />
      </div>

      <main class="w-full max-w-sm">
        <div class="mb-8 flex items-center justify-center gap-3">
          <app-logo class="size-11" />
          <span class="text-xl font-bold tracking-tight">realtime-chat</span>
        </div>

        <div class="sm:rounded-3xl sm:border sm:border-line sm:bg-canvas sm:p-8 sm:shadow-sm">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
})
export class AuthLayout {}
