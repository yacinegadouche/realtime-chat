import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthStore } from '../../core/auth/auth-store';
import { Avatar } from '../../shared/ui/avatar/avatar';
import { Button } from '../../shared/ui/button/button';
import { ThemeToggle } from '../../shared/ui/theme-toggle/theme-toggle';

/** Temporary signed-in page, replaced by the conversations screen in a later pull request. */
@Component({
  selector: 'app-home-page',
  imports: [Avatar, Button, ThemeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-dvh flex-col">
      <header class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div class="flex min-w-0 items-center gap-3">
          <app-avatar [name]="username()" status="online" size="sm" />
          <span class="truncate font-semibold">{{ username() }}</span>
        </div>
        <div class="flex items-center gap-1">
          <app-theme-toggle />
          <button appButton variant="ghost" type="button" (click)="signOut()">Sign out</button>
        </div>
      </header>

      <main class="grid flex-1 place-items-center px-6 text-center">
        <div class="flex max-w-sm flex-col items-center gap-3">
          <h1 class="text-2xl font-bold tracking-tight">You're signed in</h1>
          <p class="text-fg-muted">Your conversations will appear here very soon.</p>
        </div>
      </main>
    </div>
  `,
})
export class HomePage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected username(): string {
    return this.auth.user()?.username ?? '';
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/sign-in');
  }
}
