/**
 * A URL holds only text, so `args=label:2026` alone does not say whether 2026 was a text or a number.
 * Args from a URL are turned into the type their arg type declares, or the story's own value has
 * (Storybook's `mapArgsToTypes`).
 */
import { isRecord } from '../guards';
import type { ArgType, Args, ArgTypes } from '../types';

/** The value does not fit the type, so the story keeps its own. */
const DROP = Symbol('does not fit the type');

const DECIDED = new Set(['string', 'number', 'boolean', 'array', 'object', 'function', 'enum']);

function typeNameOf(type: unknown, own: unknown): string {
  const name = isRecord(type) ? type['name'] : type;
  if (typeof name === 'string' && DECIDED.has(name)) return name;
  return Array.isArray(own) ? 'array' : typeof own;
}

function toType(value: unknown, type: unknown, own: unknown): unknown {
  if (value === null || value === undefined) return value;
  const inner = isRecord(type) ? type['value'] : undefined;
  const name = typeNameOf(type, own);
  switch (name) {
    case 'string': {
      // `label.a:1`: an object is no text
      if (typeof value === 'string') return value;
      return typeof value === 'number' || typeof value === 'boolean' ? String(value) : DROP;
    }
    case 'number': {
      return typeof value === 'object' ? DROP : Number(value);
    }
    case 'boolean': {
      return typeof value === 'object' ? DROP : value === true || value === 'true';
    }
    case 'function': {
      return DROP;
    }
    case 'array': {
      return Array.isArray(value) ? toItems(value, inner, own) : DROP;
    }
    case 'object': {
      if (Array.isArray(value)) return toItems(value, undefined, own);
      if (value instanceof Date || !isRecord(value)) return value;
      const types = isRecord(inner) ? inner : {};
      const owns = isRecord(own) ? own : {};
      return fitting(value, (v, key) => toType(v, types[key], owns[key]));
    }
    default: {
      return value;
    }
  }
}

/** Only the changed items are in the URL, so the holes stay holes. */
function toItems(items: readonly unknown[], type: unknown, own: unknown): unknown[] {
  const owns: readonly unknown[] = Array.isArray(own) ? own : [];
  const out: unknown[] = [];
  items.forEach((item, i) => {
    const typed = toType(item, type, owns[i] ?? owns[0]);
    if (typed !== DROP) out[i] = typed;
  });
  return out;
}

function fitting(values: Args, convert: (value: unknown, key: string) => unknown): Args {
  return Object.fromEntries(
    Object.entries(values)
      .map(([key, value]) => [key, convert(value, key)] as const)
      .filter(([, value]) => value !== DROP),
  );
}

/** `urlArgs` with the types of the story's args. */
export function toArgTypes(urlArgs: Args, argTypes: ArgTypes, initialArgs: Args): Args {
  const types: Record<string, ArgType | undefined> = argTypes;
  return fitting(urlArgs, (value, key) => {
    const at = types[key];
    // `options: ['1', '2']`: the option that is written the same in the URL
    const option: unknown = at?.options?.find((o: unknown) => String(o) === String(value));
    if (option !== undefined) return option;
    return at?.mapping === undefined ? toType(value, at?.type, initialArgs[key]) : value;
  });
}
