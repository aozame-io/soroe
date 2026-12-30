/**
 * `@soroe/soroe/actions`: Storybook's `storybook/actions`. `action(name)` is a handler whose calls
 * show up in the Actions panel (a `fn()` spy, so `play` can assert it too).
 */
import { action as named } from './compile/frameworks/shared';

export { configureActions, type ActionOptions } from './shared/channel/serialize';
export { action } from './compile/frameworks/shared';

type Handler = ReturnType<typeof named>;

/**
 * `actions('onClick', 'onHover')` or `actions({ onClick: 'clicked' })`: one `action` per name, keyed
 * by the handler name, as in Storybook.
 */
export function actions(...names: (string | Record<string, string>)[]): Record<string, Handler> {
  const pairs = names.flatMap((n): [string, string][] =>
    typeof n === 'string' ? [[n, n]] : Object.entries(n),
  );
  return Object.fromEntries(pairs.map(([key, name]) => [key, named(name)]));
}
