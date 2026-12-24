/**
 * Reads values out of JSON that anybody may have written: what is not as it has to be is refused, with the place it
 * stands at, and nothing is guessed.
 */
import type { Box, Point } from '../canvas/geometry';
import { colorOf } from './color';
import { DiagramError } from './error';

/** `at` is the place in the file, such as `pages[0].things[3].box`. */
export type Read<T> = (value: unknown, at: string) => T;
export type Entry = Readonly<Record<string, unknown>>;

export const wrong = (at: string, wanted: string): DiagramError =>
  new DiagramError(`${at === '' ? 'the file' : at} has to be ${wanted}`);

const isEntry = (value: unknown): value is Entry =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const entry: Read<Entry> = (value, at) => {
  if (!isEntry(value)) throw wrong(at, 'an object');
  return value;
};
export const string: Read<string> = (value, at) => {
  if (typeof value !== 'string') throw wrong(at, 'a text');
  return value;
};
export const number: Read<number> = (value, at) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw wrong(at, 'a number');
  return value;
};
export const flag: Read<boolean> = (value, at) => {
  if (typeof value !== 'boolean') throw wrong(at, 'true or false');
  return value;
};
export const color: Read<string> = (value, at) => {
  const found = colorOf(string(value, at));
  if (found === undefined) throw wrong(at, 'a color');
  return found;
};
export const oneOf =
  <T extends string>(...names: readonly T[]): Read<T> =>
  (value, at) => {
    const found = names.find((name) => name === value);
    if (found === undefined) throw wrong(at, `one of ${names.join(', ')}`);
    return found;
  };
/** `null` is written for what has no value where the usual thing is to have one. */
export const maybe =
  <T>(read: Read<T>): Read<T | undefined> =>
  (value, at) =>
    value === null ? undefined : read(value, at);
export const list =
  <T>(read: Read<T>): Read<T[]> =>
  (value, at) => {
    if (!Array.isArray(value)) throw wrong(at, 'a list');
    return value.map((one: unknown, i) => read(one, `${at}[${String(i)}]`));
  };
export const record =
  <T>(read: Read<T>): Read<Record<string, T>> =>
  (value, at) =>
    Object.fromEntries(
      Object.entries(entry(value, at)).map(([name, one]) => [name, read(one, `${at}.${name}`)]),
    );

const numbers = (value: unknown, at: string, count: number): number[] => {
  const found = list(number)(value, at);
  if (found.length !== count) throw wrong(at, `${String(count)} numbers`);
  return found;
};
export const point: Read<Point> = (value, at) => {
  const [x = 0, y = 0] = numbers(value, at, 2);
  return { x, y };
};
export const box: Read<Box> = (value, at) => {
  const [x = 0, y = 0, width = 0, height = 0] = numbers(value, at, 4);
  if (width < 0 || height < 0) throw wrong(at, 'a box with a size');
  return { x, y, width, height };
};

/** Reads the parts of an object by their names. One that is left out has the value it usually has. */
export type Parts = {
  /** Has to be there. */
  readonly need: <T>(name: string, read: Read<T>) => T;
  readonly get: <T>(name: string, read: Read<T>, usual: T) => T;
};
export function partsOf(value: unknown, at: string): Parts {
  const from = entry(value, at);
  const place = (name: string): string => (at === '' ? name : `${at}.${name}`);
  return {
    need: (name, read) => read(from[name], place(name)),
    get: (name, read, usual) => (from[name] === undefined ? usual : read(from[name], place(name))),
  };
}
