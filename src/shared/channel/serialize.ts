/** Make values safe for structured clone / JSON: strip functions, DOM nodes, cycles and JSX elements. */
import { isRecord } from '../guards';
import type { ArgTypes } from '../types';

const MAX_DEPTH = 6;
const MAX_ITEMS = 100;

function describeEvent(e: Event): Record<string, unknown> {
  const out: Record<string, unknown> = { __event: e.type };
  const { target } = e;
  if (target instanceof Element)
    out['target'] = target.tagName.toLowerCase() + (target.id === '' ? '' : `#${target.id}`);
  if (target instanceof HTMLInputElement)
    out['value'] = target.type === 'checkbox' ? target.checked : target.value;
  else if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)
    out['value'] = target.value;
  if (e instanceof CustomEvent) out['detail'] = serializable(e.detail, MAX_DEPTH - 1);
  if (e instanceof KeyboardEvent) out['key'] = e.key;
  return out;
}

function elementName(type: unknown): string {
  if (typeof type === 'string') return type;
  if (typeof type === 'function') return type.name === '' ? 'Element' : type.name;
  return 'Element';
}

/** What stands for a value that throws when it is read: a getter of a library, a revoked proxy. */
const THROWS = '[Throws]';
function reading(read: () => unknown): unknown {
  try {
    return read();
  } catch {
    return THROWS;
  }
}

/** The bytes of a file have a key each: listing millions of them keeps the page still for seconds, Safari for minutes. */
function keysOf(obj: Record<string, unknown>): string[] {
  if (!ArrayBuffer.isView(obj)) return Object.keys(obj).slice(0, MAX_ITEMS);
  const length = 'length' in obj ? Number(obj['length']) : 0;
  return Array.from({ length: Math.min(length, MAX_ITEMS) }, (_, at) => String(at));
}

function serializeObject(
  obj: Record<string, unknown>,
  depth: number,
  seen: WeakSet<object>,
): unknown {
  if (obj['nativeEvent'] instanceof Event) return describeEvent(obj['nativeEvent']);
  if ('$$typeof' in obj) return { __element: elementName(obj['type']) };
  if (seen.has(obj)) return '[Circular]';
  if (depth > MAX_DEPTH) return '[…]';
  seen.add(obj);
  const out = Object.fromEntries(
    keysOf(obj).map((k) => [k, reading(() => serializable(obj[k], depth + 1, seen))]),
  );
  // `seen` holds the ancestors only: an object reached twice by different paths is not a cycle.
  seen.delete(obj);
  return out;
}

/** Never throws: logging a call must not break the component that made it. */
export function serializable(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  return reading(() => plain(value, depth, seen));
}

function plain(value: unknown, depth: number, seen: WeakSet<object>): unknown {
  switch (typeof value) {
    case 'string':
    case 'number':
    case 'boolean':
    case 'undefined': {
      return value;
    }
    case 'bigint': {
      return `${value}n`;
    }
    case 'function': {
      return { __fn: value.name === '' ? 'anonymous' : value.name };
    }
    case 'symbol': {
      return value.toString();
    }
    case 'object': {
      // RegExp survives structured clone (parameters.controls.include / exclude / matchers).
      if (value === null || value instanceof Date || value instanceof RegExp) return value;
      if (value instanceof Event) return describeEvent(value);
      if (value instanceof Node) return `<${value.nodeName.toLowerCase()}>`;
      if (Array.isArray(value)) {
        if (seen.has(value)) return '[Circular]';
        seen.add(value);
        const out = value.slice(0, MAX_ITEMS).map((v: unknown) => serializable(v, depth + 1, seen));
        seen.delete(value);
        return out;
      }
      return isRecord(value) ? serializeObject(value, depth, seen) : '[object]';
    }
    default: {
      return undefined;
    }
  }
}

/** Storybook's `ActionOptions` (`configureActions`). */
export type ActionOptions = {
  /** How many entries the Actions panel keeps (default 50): the oldest go first. */
  limit?: number | undefined;
  /** `false` keeps the entries when another story is opened (default `true`). */
  clearOnStoryChange?: boolean | undefined;
  /** How deep the arguments of a call are read (default 10). */
  depth?: number | undefined;
};

const actionOptions: ActionOptions = {};

/** Sets how actions are logged, for the whole catalog. Call it in the preview file. */
export function configureActions(options: ActionOptions = {}): void {
  Object.assign(actionOptions, options);
}

/** The args of a call for the Actions panel, with what `configureActions` set for the panel. */
export function actionLog(args: readonly unknown[]): {
  args: unknown[];
  limit?: number;
  keep?: true;
} {
  const { limit, clearOnStoryChange, depth = 10 } = actionOptions;
  return {
    // Reading starts above the limit of `serializable` by as much as `depth` asks for
    args: args.map((a) => serializable(a, MAX_DEPTH - depth)),
    ...(typeof limit === 'number' && limit > 0 ? { limit } : {}),
    ...(clearOnStoryChange === false ? { keep: true as const } : {}),
  };
}

/** Serialize a record of args (keys preserved). */
export function serializeArgs(args: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(args).map(([k, v]) => [k, serializable(v)]));
}

/** Arg types are plain data except `options`, which may hold anything. */
export function serializeArgTypes(argTypes: ArgTypes): ArgTypes {
  return Object.fromEntries(
    Object.entries(argTypes).map(([k, { mapping: _mapping, ...at }]) => [
      k,
      at.options === undefined
        ? at
        : { ...at, options: at.options.map((o: unknown) => serializable(o)) },
    ]),
  );
}
