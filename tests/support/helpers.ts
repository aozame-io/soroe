import type { RgbaImage } from '../../src/server/visual/png';
import { isRecord } from '../../src/shared/guards';
import type { StoryContext } from '../../src/shared/types';
import { range } from './range';

export async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  const data: unknown = await res.json();
  return data;
}

export async function readJson(path: string): Promise<unknown> {
  const data: unknown = await Bun.file(path).json();
  return data;
}

/** Ids of an `index.json` payload, in order. */
export function entryIds(index: unknown): string[] {
  if (!isRecord(index) || !isRecord(index['entries'])) throw new Error('not a story index');
  return Object.keys(index['entries']);
}

/** A story context for calling story functions directly (no DOM in bun test). */
export function context(args: Record<string, unknown>): StoryContext {
  return { args } as StoryContext;
}

/** Reads `obj.a.b.c` from untyped values, for asserting on story render output. */
export function pick(obj: unknown, ...keys: string[]): unknown {
  return keys.reduce<unknown>((cur, key) => (isRecord(cur) ? cur[key] : undefined), obj);
}

/** A `width`×`height` image filled with one colour, with optional single-pixel overrides. */
export function solid(
  width: number,
  height: number,
  rgba: [number, number, number, number],
  pixels: Record<string, [number, number, number, number]> = {},
): RgbaImage {
  const data = new Uint8Array(width * height * 4);
  range(0, height).forEach((y) => {
    range(0, width).forEach((x) => {
      data.set(pixels[`${String(x)},${String(y)}`] ?? rgba, (y * width + x) * 4);
    });
  });
  return { width, height, data };
}
