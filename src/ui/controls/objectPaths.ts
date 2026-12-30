/** Changes to one place inside an object or array arg. Nothing is changed in place. */
import { unknown } from '#vendor/valibot.js';

import { isRecord } from '../../shared/guards';
import { readJson } from '../../shared/model/read';

/** The keys and indexes that lead from the arg to a value in it. */
export type Path = readonly (string | number)[];

export type Container = unknown[] | Record<string, unknown>;

export const isContainer = (value: unknown): value is Container =>
  Array.isArray(value) || (isRecord(value) && !(value instanceof Date));

/** The keys of an object, or the indexes of an array, with their values. */
export const entriesOf = (value: Container): [string | number, unknown][] =>
  Array.isArray(value) ? value.map((item, i) => [i, item]) : Object.entries(value);

/** What typed text stands for, as in Storybook: JSON where it is JSON, else the text itself. */
export function parseText(text: string): unknown {
  const value = readJson(unknown(), text);
  return value === undefined ? text : value;
}

/** The text that `parseText` reads back to the value. */
export const textOf = (value: unknown): string =>
  value === undefined ? 'undefined' : JSON.stringify(value);

function child(value: unknown, key: string | number): unknown {
  if (Array.isArray(value)) return typeof key === 'number' ? value[key] : undefined;
  return isRecord(value) ? value[String(key)] : undefined;
}

function withChild(value: unknown, key: string | number, next: unknown): Container {
  if (Array.isArray(value)) {
    const items: unknown[] = value;
    const copy = [...items];
    if (typeof key === 'number') copy[key] = next;
    return copy;
  }
  return { ...(isRecord(value) ? value : {}), [String(key)]: next };
}

/** The arg with `value` at `path`. The empty path is the arg itself. */
export function setAt(root: unknown, path: Path, value: unknown): unknown {
  const [key, ...rest] = path;
  if (key === undefined) return value;
  return withChild(root, key, setAt(child(root, key), rest, value));
}

function without(value: unknown, key: string | number): unknown {
  if (Array.isArray(value)) return value.filter((_, i) => i !== key);
  if (!isRecord(value)) return value;
  return Object.fromEntries(Object.entries(value).filter(([name]) => name !== String(key)));
}

/** The arg without what is at `path`: an array gets shorter. */
export function removeAt(root: unknown, path: Path): unknown {
  const [key, ...rest] = path;
  if (key === undefined) return root;
  if (rest.length === 0) return without(root, key);
  return withChild(root, key, removeAt(child(root, key), rest));
}

/** What is at `path`. */
export const getAt = (root: unknown, path: Path): unknown =>
  path.reduce((value, key) => child(value, key), root);

/** The arg with one more value in the container at `path`: at the end of an array, or under `key`. */
export function addAt(root: unknown, path: Path, key: string, value: unknown): unknown {
  const target = getAt(root, path);
  if (Array.isArray(target)) {
    const items: unknown[] = target;
    return setAt(root, path, [...items, value]);
  }
  return setAt(root, [...path, key], value);
}
