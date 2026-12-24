/**
 * How much a model may ask for. A file that someone sent can be small and still name the same part a
 * million times, or say that it holds a billion numbers: that is found before three.js gets to it.
 */
import { ModelError } from './engine';

export const MOST = {
  /** Corners of triangles that are drawn, each time they are: 20 million triangles. */
  corners: 60_000_000,
  /** Things that are drawn one after the other. */
  parts: 100_000,
  /** Pixels of all pictures: 32 of 4096 by 4096. */
  pixels: 2 ** 29,
  /** Bytes of numbers that a glTF makes in memory. */
  bytes: 2 ** 30,
  /** What an avatar works out for each picture: hair, what it may touch and all that it moves. */
  steps: 100_000,
  /** Bytes of a 3MF when it is unpacked. */
  unpacked: 2 ** 27,
} as const;

/** Throws where a number is past its limit, or is no number at all. */
export function within(what: keyof typeof MOST, value: number): void {
  if (!(value >= 0)) throw new ModelError('invalid', `Not a number of ${what}`);
  if (value > MOST[what]) throw new ModelError('large', `Too many ${what}: ${String(value)}`);
}
