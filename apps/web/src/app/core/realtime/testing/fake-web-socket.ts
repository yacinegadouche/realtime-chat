/** Minimal WebSocket stand-in that a test opens, feeds and closes by hand. */
export class FakeWebSocket {
  static instances: FakeWebSocket[] = [];

  onopen: (() => void) | null = null;
  onmessage: ((message: MessageEvent<string>) => void) | null = null;
  onclose: (() => void) | null = null;
  readonly sent: string[] = [];
  readyState: number = WebSocket.CONNECTING;
  closed = false;

  constructor(readonly url: string) {
    FakeWebSocket.instances.push(this);
  }

  static latest(): FakeWebSocket {
    const socket = FakeWebSocket.instances.at(-1);
    if (!socket) {
      throw new Error('No WebSocket was opened');
    }
    return socket;
  }

  send(data: string): void {
    this.sent.push(data);
  }

  close(): void {
    this.closed = true;
    this.readyState = WebSocket.CLOSED;
  }

  /** Simulates the server accepting the connection. */
  open(): void {
    this.readyState = WebSocket.OPEN;
    this.onopen?.();
  }

  /** Simulates the server pushing a message. */
  receive(data: unknown): void {
    this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(data) }));
  }

  /** Simulates the connection dropping. */
  drop(): void {
    this.readyState = WebSocket.CLOSED;
    this.onclose?.();
  }
}

export function fakeWebSocketFactory(url: string): WebSocket {
  return new FakeWebSocket(url) as unknown as WebSocket;
}
