/** Wraps function args (and `action` arg types) so every call is reported to the Actions panel. */
import { actionLog } from '../../shared/channel/serialize';
import type { Args } from '../../shared/types';
import type { PreparedStory } from '../../story/run/compose';

type Wrapped = { orig: unknown; wrapped: (...a: unknown[]) => unknown };

/** Vitest's spies (`_isMockFunction`) and the small `fn` of `soroe` (`isMockFunction`). */
function isSpy(v: unknown): v is (...a: unknown[]) => unknown {
  if (typeof v !== 'function') return false;
  return Reflect.get(v, '_isMockFunction') === true || Reflect.get(v, 'isMockFunction') === true;
}

export type ActionReporter = (
  storyId: string,
  name: string,
  log: ReturnType<typeof actionLog>,
) => void;

export function createActions(report: ActionReporter) {
  // Keep wrapper identity stable across re-renders so components don't see new callbacks every time.
  const cache = new Map<string, Wrapped>();

  const wrap = (storyId: string, key: string, name: string, orig: unknown): Wrapped['wrapped'] => {
    const cached = cache.get(key);
    if (cached !== undefined && cached.orig === orig) return cached.wrapped;
    const log = (a: unknown[]): void => {
      report(storyId, name, actionLog(a));
    };
    // A spy (`fn()` from @soroe/soroe/test) stays the same spy, so `expect(args.onClick)
    // .toHaveBeenCalled()` works in play, as in Storybook; its calls are logged on the way through.
    const wrapped: Wrapped['wrapped'] = isSpy(orig)
      ? new Proxy(orig, {
          apply(target, thisArg, a: unknown[]): unknown {
            log(a);
            return Reflect.apply(target, thisArg, a);
          },
        })
      : (...a: unknown[]): unknown => {
          log(a);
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
