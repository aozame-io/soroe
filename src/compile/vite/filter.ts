/** The hooks of a Vite plugin: plain functions or `{ filter, handler }`, and what a filter lets through. */
import { isRecord } from '../../shared/guards';

export type Plugin = Record<string, unknown>;
type HookName = 'resolveId' | 'load' | 'transform' | 'buildStart';
type Subject = { id: string; code?: string; moduleType?: string };

type Hook = { handler: (...args: unknown[]) => unknown; matches: (subject: Subject) => boolean };

type Test = (value: string) => boolean;

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value]);

/** One pattern: an expression, or a string, which is a glob for files and text to find in code. */
function toTest(pattern: unknown, kind: 'id' | 'code'): Test[] {
  if (pattern instanceof RegExp)
    return [
      (value) => {
        pattern.lastIndex = 0;
        return pattern.test(value);
      },
    ];
  if (typeof pattern !== 'string') return [];
  if (kind === 'code') return [(value) => value.includes(pattern)];
  const glob = new Bun.Glob(pattern);
  return [(value) => value === pattern || glob.match(value)];
}

/** `filter.id` / `filter.code` in any of its forms: a pattern, a list, or `{ include, exclude }`. */
function patternTest(filter: unknown, kind: 'id' | 'code'): Test {
  if (filter === undefined) return () => true;
  const sides =
    isRecord(filter) && !(filter instanceof RegExp) ? filter : { include: filter, exclude: [] };
  const tests = (value: unknown): Test[] =>
    listOf(value ?? []).flatMap((pattern) => toTest(pattern, kind));
  const include = tests(sides['include']);
  const exclude = tests(sides['exclude']);
  return (value) =>
    !exclude.some((t) => t(value)) && (include.length === 0 || include.some((t) => t(value)));
}

function matcher(filter: unknown): Hook['matches'] {
  // Rolldown's composed filters (a list of expressions) are an optimization: the hook checks again
  if (!isRecord(filter)) return () => true;
  const id = patternTest(filter['id'], 'id');
  const code = patternTest(filter['code'], 'code');
  const types = isRecord(filter['moduleType'])
    ? filter['moduleType']['include']
    : filter['moduleType'];
  return (subject) =>
    id(subject.id) &&
    (subject.code === undefined || code(subject.code)) &&
    (types === undefined ||
      subject.moduleType === undefined ||
      listOf(types).includes(subject.moduleType));
}

const hooks = new WeakMap<Plugin, Map<string, Hook | undefined>>();

/** The hook `name` of `plugin`, if it has one. */
export function hookOf(plugin: Plugin, name: HookName): Hook | undefined {
  let known = hooks.get(plugin);
  if (known === undefined) {
    known = new Map();
    hooks.set(plugin, known);
  }
  if (known.has(name)) return known.get(name);
  const value = plugin[name];
  const handler = isRecord(value) ? value['handler'] : value;
  const hook =
    typeof handler === 'function'
      ? {
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 関数であることは見た（引数は Vite のフックの決まり）
          handler: handler as Hook['handler'],
          matches: matcher(isRecord(value) ? value['filter'] : undefined),
        }
      : undefined;
  known.set(name, hook);
  return hook;
}
