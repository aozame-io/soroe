/**
 * The socket to the dev server: its messages (index, changes, review, …), and, both ways, the
 * channel events of addons with a server part and the statuses.
 */
import { isRecord } from '../../guards';
import { applyPatch, diffStatuses, toStatusPatch } from '../../status/statusPatch';
import type { TestCommand } from '../../status/testWidgetState';
import type { App } from './app';
import { dispatchEvent } from './registry';
import { config } from './state';
import { sharedStatuses } from './statusApi';

let socket: WebSocket | undefined;

function post(msg: Record<string, unknown>): void {
  if (config.wsToken !== undefined && socket?.readyState === WebSocket.OPEN)
    socket.send(JSON.stringify(msg));
}

/** A command of the test widget (./testWidget.ts). */
export function sendTestCommand(command: TestCommand): void {
  post({ type: 'tests', ...command });
}

/** An addon's event also goes to the dev server when an addon listens there. */
export function sendToServer(event: string, args: unknown[]): void {
  if (config.serverChannel && !event.startsWith('UNIVERSAL_STORE:'))
    post({ type: 'event', event, args });
}

/** Handles the two shared kinds of message; false for the others. */
function onSharedMessage(app: App, msg: Record<string, unknown>): boolean {
  if (msg['type'] === 'event' && typeof msg['event'] === 'string') {
    const args: unknown[] = Array.isArray(msg['args']) ? msg['args'] : [];
    app.post({ type: 'addonEvent', event: msg['event'], args });
    dispatchEvent(msg['event'], args);
    return true;
  }
  if (msg['type'] === 'statuses') {
    const patch = toStatusPatch(msg['patch']);
    sharedStatuses.setState((state) => applyPatch(state, patch), 'server');
    return true;
  }
  return false;
}

export function connectDevServer(
  app: App,
  onMessage: (msg: Record<string, unknown>) => void,
): void {
  sharedStatuses.onStateChange((after, before, source) => {
    const patch = source === 'server' ? undefined : diffStatuses(before, after);
    if (patch !== undefined) post({ type: 'statuses', patch });
  });
  // True once a socket of this page has closed: the next one that opens is a reconnection
  let lost = false;
  const connect = (): void => {
    const url = new URL('/__soroe/ws', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    if (config.wsToken !== undefined) url.searchParams.set('token', config.wsToken);
    socket = new WebSocket(url.href);
    socket.addEventListener('open', () => {
      // Back after the server was away. It may be another one (restarted): its token is new, so
      // this page could not send to it, and the preview's HMR socket does not come back by itself.
      // Loading the page again gets all of that, as Vite's client does; the URL keeps the story.
      if (lost) {
        location.reload();
        return;
      }
      // What addons set before the socket was there
      const patch = diffStatuses({}, sharedStatuses.getState());
      if (patch !== undefined) post({ type: 'statuses', patch });
    });
    socket.addEventListener('message', (ev) => {
      const msg: unknown = JSON.parse(String(ev.data));
      if (isRecord(msg) && !onSharedMessage(app, msg)) onMessage(msg);
    });
    socket.addEventListener(
      'close',
      () => {
        lost = true;
        setTimeout(connect, 1000);
      },
      { once: true },
    );
  };
  connect();
}
