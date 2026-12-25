/** Stand-ins for the two windows of a frame, for the tests of the link between them. Both ends run in one window. */
import { afterEach } from 'bun:test';

import { FrameError } from '../../../packages/ui/jsx/lib/frameChannel';
import { ORIGIN } from '../../dom';

type Posted = { data: unknown; target: string; ports: MessagePort[] };
type Closing = { close: () => void };

const open: Closing[] = [];
const realParent = Object.getOwnPropertyDescriptor(globalThis, 'parent');
afterEach(() => {
  open.splice(0).forEach((link) => {
    link.close();
  });
  if (realParent !== undefined) Object.defineProperty(globalThis, 'parent', realParent);
});
export const kept = <Link extends Closing>(link: Link): Link => {
  open.push(link);
  return link;
};

/** A window that keeps what is posted to it, and may hand it on as an event from another window. */
export function windowLike(deliverAs?: { source: unknown; origin: string }) {
  const posted: Posted[] = [];
  const win = {
    postMessage(data: unknown, target: string, ports: MessagePort[] = []) {
      posted.push({ data, target, ports });
      if (deliverAs === undefined) return;
      globalThis.dispatchEvent(
        new MessageEvent('message', {
          data,
          origin: deliverAs.origin,
          source: deliverAs.source as MessageEventSource,
          ports,
        }),
      );
    },
  };
  return { win, posted };
}

/** An iframe as far as the link looks at it. */
export function frameLike(
  inside: unknown,
  attributes: Record<string, string> = {},
): HTMLIFrameElement {
  const frame = document.createElement('iframe');
  Object.entries(attributes).forEach(([name, value]) => {
    frame.setAttribute(name, value);
  });
  Object.defineProperty(frame, 'contentWindow', { value: inside });
  return frame;
}

export const said = (
  data: unknown,
  source: unknown,
  origin: string,
  ports: MessagePort[] = [],
): void => {
  globalThis.dispatchEvent(
    new MessageEvent('message', { data, origin, source: source as MessageEventSource, ports }),
  );
};
export const hello = (session = 'one'): Record<string, unknown> => ({
  'soroe-frame': 'hello',
  version: 1,
  session,
});
/** The error a call fails with, if it is one of the link's. */
export const failure = async (call: Promise<unknown>): Promise<FrameError | undefined> => {
  try {
    await call;
    return undefined;
  } catch (error) {
    return error instanceof FrameError ? error : undefined;
  }
};
export const code = async (call: Promise<unknown>): Promise<unknown> => {
  try {
    await call;
    return 'no error';
  } catch (error) {
    return error instanceof FrameError ? error.code : error;
  }
};

/**
 * Both ends: the page inside sees the page around as its `parent`, and each one's messages reach the
 * other as events from the right window and origin.
 */
export function pair(aroundOrigin = ORIGIN) {
  const origins = { around: aroundOrigin, inside: 'https://inside.example' };
  const ends: { around?: unknown; inside?: unknown } = {};
  const inside = windowLike({
    get source() {
      return ends.around;
    },
    origin: origins.around,
  });
  const around = windowLike({
    get source() {
      return ends.inside;
    },
    origin: origins.inside,
  });
  ends.around = around.win;
  ends.inside = inside.win;
  Object.defineProperty(globalThis, 'parent', { value: around.win, configurable: true });
  const frame = frameLike(inside.win, { src: `${origins.inside}/page` });
  return { frame, inside, around };
}
