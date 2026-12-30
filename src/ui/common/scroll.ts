/**
 * Scrolling two canvases together while they are compared (`compare`). The other catalog can live on
 * another origin, so this does not use the channel (./channel.ts): the messages carry nothing but a
 * scroll position, and each side checks which window they come from.
 */
import { nullable, object } from '#vendor/valibot.js';

import { read } from '../../shared/model/read';
import { amount } from '../../shared/model/text';

export type ScrollPosition = { x: number; y: number };

const KEY = 'soroeScroll';

/** A page written from right to left counts to the left, below zero. */
const Pixels = amount('ScrollPixels', { min: -1e9, max: 1e9, whole: false });
const ScrollMessage = object({ [KEY]: nullable(object({ x: Pixels, y: Pixels })) });

/** The position in a message, `null` for "stop sharing", `undefined` for any other message. */
export const readScroll = (data: unknown): ScrollPosition | null | undefined =>
  read(ScrollMessage, data)?.[KEY];

export function sendScroll(target: Window, position: ScrollPosition | null): void {
  // Any origin may read a scroll position, and the manager does not always know the other one's
  target.postMessage({ [KEY]: position }, '*');
}
