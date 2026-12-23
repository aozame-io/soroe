/**
 * The dev server's side of the channel and of the status store. An addon's preset gets the channel
 * in `experimental_serverChannel(channel, options)`, as in Storybook, and may set statuses with
 * `experimental_getStatusStore` from `@soroe/soroe/core-server`.
 */
import { isRecord } from '../guards';
import { log } from '../log';
import { applyPatch, diffStatuses, toStatusPatch, type StatusPatch } from '../status/statusPatch';
import { createSharedStatuses, type SharedStatuses } from '../status/statusStore';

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
    for (const listener of listeners.get(event) ?? []) {
      try {
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Storybook と同じく、リスナーの引数の型は送る側と受ける側の約束
        (listener as (...a: unknown[]) => void)(...args);
      } catch (error) {
        log.error(`addon listener for "${event}" failed: ${String(error)}`);
      }
    }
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
  /** Other messages of the pages, by their `type`. */
  handlers: Record<string, (msg: Record<string, unknown>) => void> = {},
) {
  const statuses = serverStatuses();
  const broadcast = (msg: ServerSyncMessage, except?: Socket): void => {
    const data = JSON.stringify(msg);
    for (const socket of sockets) if (socket !== except) socket.send(data);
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
      let msg: unknown;
      try {
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      if (!isRecord(msg)) return;
      if (msg['type'] === 'event' && typeof msg['event'] === 'string') {
        dispatch(msg['event'], Array.isArray(msg['args']) ? msg['args'] : []);
      } else if (msg['type'] === 'statuses') {
        from = socket;
        try {
          const patch = toStatusPatch(msg['patch']);
          statuses.setState((state) => applyPatch(state, patch), 'manager');
        } finally {
          from = undefined;
        }
      } else if (typeof msg['type'] === 'string') handlers[msg['type']]?.(msg);
    },
    close: stop,
  };
}
