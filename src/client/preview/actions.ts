/** Wraps function args (and `action` arg types) so every call is reported to the Actions panel. */
import type { PreparedStory } from '../../compose';
import type { Args } from '../../types';
import { serializable } from '../serialize';

type Wrapped = { orig: unknown; wrapped: (...a: unknown[]) => unknown };

export type ActionReporter = (storyId: string, name: string, args: unknown[]) => void;

export function createActions(report: ActionReporter) {
  // Keep wrapper identity stable across re-renders so components don't see new callbacks every time.
  const cache = new Map<string, Wrapped>();

  const wrap = (storyId: string, key: string, name: string, orig: unknown): Wrapped['wrapped'] => {
    const cached = cache.get(key);
    if (cached !== undefined && cached.orig === orig) return cached.wrapped;
    const wrapped = (...a: unknown[]): unknown => {
      report(
        storyId,
        name,
        a.map((v) => serializable(v)),
      );
      return typeof orig === 'function' ? Reflect.apply(orig, undefined, a) : undefined;
    };
    cache.set(key, { orig, wrapped });
    return wrapped;
  };

  return {
    withActions(prepared: PreparedStory, args: Args): Args {
      const wrappedEntries = Object.entries(prepared.argTypes).flatMap(([key, at]) => {
        const orig: unknown = args[key];
        const isAction = at.action !== undefined && at.action !== false;
        if (typeof orig !== 'function' && !(isAction && orig === undefined)) return [];
        const name = typeof at.action === 'string' ? at.action : key;
        return [[key, wrap(prepared.id, key, name, orig)] as const];
      });
      return { ...args, ...Object.fromEntries(wrappedEntries) };
    },
    reset(): void {
      cache.clear();
    },
  };
}
