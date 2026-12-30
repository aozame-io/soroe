/**
 * The dev server's side of the channel and of the status store. An addon's preset gets the channel
 * in `experimental_serverChannel(channel, options)`, as in Storybook, and may set statuses with
 * `experimental_getStatusStore` from `@soroe/soroe/core-server`.
 */
import { log } from '../../shared/log';
import { readJson } from '../../shared/model/read';
import { PageMessage } from '../../shared/status/pageMessages';
import { applyPatch, diffStatuses, type StatusPatch } from '../../shared/status/statusPatch';
import { createSharedStatuses, type SharedStatuses } from '../../shared/status/statusStore';
import type { TestCommand } from '../../shared/status/testWidgetState';

type Listener = (...args: never[]) => void;

/** Same members as Storybook's channel. Events go to every open catalog page, and come from them. */
export type ServerChannel = {
  emit: (event: string, ...args: unknown[]) => void;
  on: (event: string, listener: Listener) => void;
  off: (event: string, listener: Listener) => void;
  once: (event: string, listener: Listener) => void;
  addListener: (event: string, listener: Listener) => void;
  removeListener: (event: string, listener: Listener) => void;
};

export type ServerSyncMessage =
  | { type: 'event'; event: string; args: unknown[] }
  | { type: 'statuses'; patch: StatusPatch };

const KEY = Symbol.for('soroe.server.statuses');

/** One store per process, even when an addon loads another copy of the package. */
export function serverStatuses(): SharedStatuses {
  const g: Record<symbol, SharedStatuses | undefined> = globalThis;
  return (g[KEY] ??= createSharedStatuses());
}

function createChannel(send: (event: string, args: unknown[]) => void): {
  channel: ServerChannel;
  dispatch: (event: string, args: unknown[]) => void;
} {
  const listeners = new Map<string, Set<Listener>>();
  const on = (event: string, listener: Listener): void => {
    listeners.set(event, (listeners.get(event) ?? new Set()).add(listener));
  };
  const off = (event: string, listener: Listener): void => {
    listeners.get(event)?.delete(listener);
  };
  const dispatch = (event: string, args: unknown[]): void => {
    listeners.get(event)?.forEach((listener) => {
      try {
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Storybook と同じく、リスナーの引数の型は送る側と受ける側の約束
        (listener as (...a: unknown[]) => void)(...args);
      } catch (error) {
        log.error(`addon listener for "${event}" failed: ${String(error)}`);
      }
    });
  };
  const channel: ServerChannel = {
    emit: (event, ...args) => {
      send(event, args);
      dispatch(event, args);
    },
    on,
    off,
    once: (event, listener) => {
      const wrapped = (...args: never[]): void => {
        off(event, wrapped);
        listener(...args);
      };
      on(event, wrapped);
    },
    addListener: on,
    removeListener: off,
  };
  return { channel, dispatch };
}

type Socket = { send: (data: string) => unknown };

/** Connects the channel and the status store to the pages' sockets. */
export function serverLink(
  sockets: ReadonlySet<Socket>,
  /** What a page asks of the test widget. */
  onTests?: (command: TestCommand) => void,
) {
  const statuses = serverStatuses();
  const broadcast = (msg: ServerSyncMessage, except?: Socket): void => {
    const data = JSON.stringify(msg);
    sockets.forEach((socket) => {
      if (socket !== except) socket.send(data);
    });
  };
  const { channel, dispatch } = createChannel((event, args) => {
    broadcast({ type: 'event', event, args });
  });
  /** The page whose change is being applied: it does not get it back. */
  let from: Socket | undefined;
  const stop = statuses.onStateChange((after, before) => {
    const patch = diffStatuses(before, after);
    if (patch !== undefined) broadcast({ type: 'statuses', patch }, from);
  });
  return {
    channel,
    /** A page connected: it gets the statuses there are. */
    open(socket: Socket): void {
      const patch = diffStatuses({}, statuses.getState());
      const msg: ServerSyncMessage | undefined = patch && { type: 'statuses', patch };
      if (msg !== undefined) socket.send(JSON.stringify(msg));
    },
    /** A message of a page (anything else is ignored). */
    message(socket: Socket, raw: string): void {
      const msg = readJson(PageMessage, raw);
      if (msg === undefined) return;
      if (msg.type === 'event') dispatch(msg.event, msg.args);
      else if (msg.type === 'tests') onTests?.(msg);
      else {
        from = socket;
        try {
          statuses.setState((state) => applyPatch(state, msg.patch), 'manager');
        } finally {
          from = undefined;
        }
      }
    },
    close: stop,
  };
}
