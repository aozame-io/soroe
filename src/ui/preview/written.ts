/** Function args that someone wrote in Controls (../writtenCode.ts), as the functions a story gets. */
import type { WrittenCode } from '../../shared/channel/writtenCode';
import type { Args } from '../../shared/types';
import { compile, problemOf } from '../common/writtenCode';
import { toError } from './dom';

type Fn = (this: unknown, ...args: unknown[]) => unknown;
type Spy = Fn & { withImplementation: (run: Fn, during: () => void) => unknown };

const isFn = (value: unknown): value is Fn => typeof value === 'function';
const isSpy = (value: unknown): value is Spy =>
  isFn(value) && isFn(Reflect.get(value, 'withImplementation'));

const texts = new WeakMap<Fn, WrittenCode>();

/** What was written, by the arg. The text comes from here only, so no value of an arg can pass as code. */
export function codeOf(args: Args): Record<string, WrittenCode> {
  return Object.fromEntries(
    Object.entries(args).flatMap(([key, value]) => {
      const code = isFn(value) ? texts.get(value) : undefined;
      return code === undefined ? [] : [[key, code]];
    }),
  );
}

/**
 * The function for `text`. A text that cannot run does nothing when it is called, and an error of the
 * code ends here: what someone is in the middle of writing must not take the component off the page
 * (Bun's dev server covers the page for every error that nobody catches). A promise that is rejected
 * still reaches the component. `told` is called when the error of the last call changes.
 */
function written(text: string, own: unknown, told: () => void): Fn {
  const code: WrittenCode = { text };
  const note = (error: string | undefined): void => {
    if (code.error === error) return;
    code.error = error;
    told();
  };
  const failed = (error: unknown): void => {
    note(String(toError(error)));
  };
  /** Its errors are also the component's: this only looks on. */
  const follow = async (result: Promise<unknown>): Promise<void> => {
    try {
      await result;
      note(undefined);
    } catch (error) {
      failed(error);
    }
  };
  let made: unknown;
  const run: Fn = function run(...args) {
    if (problemOf(text) !== undefined) return undefined;
    try {
      made ??= compile(text)();
      if (!isFn(made)) throw new TypeError('the code is not a function');
      const result = Reflect.apply(made, this, args);
      if (result instanceof Promise) void follow(result);
      else note(undefined);
      return result;
    } catch (error) {
      failed(error);
      console.error(error);
      return undefined;
    }
  };
  // The story's own `fn()` stays the spy that its play function asks about
  const fn = isSpy(own)
    ? new Proxy(own, {
        apply(spy, self, args: unknown[]): unknown {
          let result: unknown;
          spy.withImplementation(run, () => {
            result = Reflect.apply(spy, self, args);
          });
          return result;
        },
      })
    : run;
  texts.set(fn, code);
  return fn;
}

/** `args` with the functions for the written texts. `own` are the story's args before any change. */
export const withCode = (
  args: Args,
  code: Readonly<Record<string, string>>,
  own: Args,
  told: () => void,
): Args => ({
  ...args,
  ...Object.fromEntries(
    Object.entries(code).map(([key, text]) => [key, written(text, own[key], told)]),
  ),
});
