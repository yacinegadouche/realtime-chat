import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { InboxPanel } from '../inbox/inbox-panel';

/**
 * Signed-in layout. Large screens show the conversation list and the selected screen side by
 * side; phones show one at a time: the list at /, the selected screen anywhere else.
 */
@Component({
  selector: 'app-shell-page',
  imports: [InboxPanel, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex h-dvh">
      <aside
        class="min-w-0 flex-1 flex-col border-line lg:w-[360px] lg:flex-none lg:border-r xl:w-[400px]"
        [class]="atHome() ? 'flex' : 'hidden lg:flex'"
      >
        <app-inbox-panel />
      </aside>
      <div class="min-w-0 flex-1 flex-col" [class]="atHome() ? 'hidden lg:flex' : 'flex'">
        <router-outlet />
      </div>
    </div>
  `,
})
export class ShellPage {
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly atHome = computed(() => this.url().split(/[?#]/)[0] === '/');
}
