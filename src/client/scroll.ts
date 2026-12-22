/**
 * Scrolling two canvases together while they are compared (`compare`). The other catalog can live on
 * another origin, so this does not use the channel (./channel.ts): the messages carry nothing but a
 * scroll position, and each side checks which window they come from.
 */
import { isRecord } from '../guards';

export type ScrollPosition = { x: number; y: number };

const KEY = 'soroeScroll';

/** The position in a message, `null` for "stop sharing", `undefined` for any other message. */
export function readScroll(data: unknown): ScrollPosition | null | undefined {
  if (!isRecord(data)) return undefined;
  const value = data[KEY];
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  const { x, y } = value;
  return typeof x === 'number' && typeof y === 'number' ? { x, y } : undefined;
}

export function sendScroll(target: Window, position: ScrollPosition | null): void {
  // Any origin may read a scroll position, and the manager does not always know the other one's
  target.postMessage({ [KEY]: position }, '*');
}
