import {
  DOCUMENT,
  DestroyRef,
  Injectable,
  InjectionToken,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { type ServerEvent, serverEventSchema } from '@realtime-chat/shared';
import { type Observable, Subject, filter } from 'rxjs';
import { AuthGateway } from '../auth/auth-gateway';
import { AuthStore } from '../auth/auth-store';
import { RUNTIME_CONFIG } from '../config/runtime-config';

export type RealtimeStatus = 'offline' | 'connecting' | 'online';

/** Opens WebSockets. Replaced in tests by a fake that the test drives. */
export const WEB_SOCKET_FACTORY = new InjectionToken<(url: string) => WebSocket>(
  'WEB_SOCKET_FACTORY',
  { providedIn: 'root', factory: () => (url) => new WebSocket(url) },
);

/** API Gateway closes connections that stay silent for 10 minutes. */
export const PING_INTERVAL_MS = 5 * 60 * 1000;
const MAX_RECONNECT_DELAY_MS = 30_000;

/**
 * Keeps one WebSocket open while a user is signed in, and reconnects with exponential
 * backoff when it drops. Pushed events are validated, then published on `events`.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeClient {
  private readonly auth = inject(AuthStore);
  private readonly gateway = inject(AuthGateway);
  private readonly openSocket = inject(WEB_SOCKET_FACTORY);
  private readonly url = inject(RUNTIME_CONFIG).websocketUrl;

  private readonly currentStatus = signal<RealtimeStatus>('offline');
  private readonly eventStream = new Subject<ServerEvent>();
  private readonly openStream = new Subject<void>();

  private socket: WebSocket | null = null;
  private wanted = false;
  private attempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  private pingTimer: ReturnType<typeof setInterval> | undefined;

  readonly status = this.currentStatus.asReadonly();
  readonly events = this.eventStream.asObservable();
  /**
   * Emits each time the connection opens, and when the tab comes back to the foreground with
   * the connection still open, so listeners can catch up on events they may have missed.
   */
  readonly opened = this.openStream.asObservable();

  /** Events of one type, typed accordingly: `on('message')` emits message events only. */
  on<T extends ServerEvent['type']>(type: T): Observable<Extract<ServerEvent, { type: T }>> {
    return this.events.pipe(
      filter((event): event is Extract<ServerEvent, { type: T }> => event.type === type),
    );
  }

  constructor() {
    effect(() => {
      const signedIn = this.auth.isSignedIn();
      untracked(() => {
        if (signedIn) {
          this.start();
        } else {
          this.stop();
        }
      });
    });

    // Browsers throttle background tabs, and their connection can drop unnoticed: check it as
    // soon as the tab is visible again or the network comes back.
    const document = inject(DOCUMENT);
    const window = document.defaultView;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        this.resume();
      }
    };
    const onOnline = () => {
      this.resume();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window?.addEventListener('online', onOnline);

    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window?.removeEventListener('online', onOnline);
      this.stop();
    });
  }

  private start(): void {
    if (this.wanted) {
      return;
    }
    this.wanted = true;
    void this.connect();
  }

  /**
   * Sends an action to the server, such as `{ action: 'typing', to }`. Only for signals that can
   * be lost, like typing: nothing is sent while disconnected.
   */
  send(action: { action: string } & Record<string, unknown>): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(action));
    }
  }

  /** Reconnects now instead of waiting for the backoff, or resyncs if still connected. */
  private resume(): void {
    if (!this.wanted) {
      return;
    }
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.openStream.next();
    } else if (!this.socket) {
      clearTimeout(this.reconnectTimer);
      this.attempt = 0;
      void this.connect();
    }
  }

  private stop(): void {
    this.wanted = false;
    clearTimeout(this.reconnectTimer);
    this.closeSocket();
    this.currentStatus.set('offline');
  }

  private async connect(): Promise<void> {
    this.currentStatus.set('connecting');
    const token = await this.gateway.accessToken();
    if (!this.wanted) {
      return;
    }
    if (!token) {
      this.scheduleReconnect();
      return;
    }
    const socket = this.openSocket(`${this.url}?token=${encodeURIComponent(token)}`);
    this.socket = socket;

    socket.onopen = () => {
      this.attempt = 0;
      this.currentStatus.set('online');
      this.pingTimer = setInterval(() => {
        socket.send(JSON.stringify({ action: 'ping' }));
      }, PING_INTERVAL_MS);
      this.openStream.next();
    };
    socket.onmessage = (message: MessageEvent<string>) => {
      this.publish(message.data);
    };
    socket.onclose = () => {
      clearInterval(this.pingTimer);
      if (this.socket === socket) {
        this.socket = null;
        this.scheduleReconnect();
      }
    };
  }

  private publish(data: string): void {
    let payload: unknown;
    try {
      payload = JSON.parse(data);
    } catch {
      return;
    }
    const result = serverEventSchema.safeParse(payload);
    if (result.success) {
      this.eventStream.next(result.data);
    }
  }

  /** Waits 1 s, 2 s, 4 s… up to 30 s, randomized so clients do not all retry at once. */
  private scheduleReconnect(): void {
    if (!this.wanted) {
      return;
    }
    this.currentStatus.set('connecting');
    const delay = Math.min(MAX_RECONNECT_DELAY_MS, 1000 * 2 ** this.attempt);
    this.attempt += 1;
    this.reconnectTimer = setTimeout(
      () => {
        void this.connect();
      },
      delay / 2 + Math.random() * (delay / 2),
    );
  }

  private closeSocket(): void {
    clearInterval(this.pingTimer);
    const socket = this.socket;
    this.socket = null;
    socket?.close();
  }
}
