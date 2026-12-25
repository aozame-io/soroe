/**
 * The `jsx-runtime` and `jsx-dev-runtime` of hono/jsx, with the texts of the stories in the language of
 * the toolbar, as ../react/jsxRuntime.ts does it for React.
 *
 * hono/jsx knows no `defaultValue` and `defaultChecked`: an app with it writes `value` and `checked`
 * (docs/ui/install.md). The stories are the same for all three frameworks, so it is done for them here.
 */
import { jsxDEV as ownDev } from 'hono/jsx/jsx-dev-runtime';
import { jsx as own, jsxs as ownAll } from 'hono/jsx/jsx-runtime';

import { elementInWords } from '../stories/inWords';

const AT_FIRST = { defaultValue: 'value', defaultChecked: 'checked' };

function propsOf<Props>(type: unknown, props: Props): Props {
  if (typeof props !== 'object' || props === null) return props;
  const next = { ...props, ...elementInWords(type, props) };
  if (typeof type !== 'string') return next;
  for (const [name, now] of Object.entries(AT_FIRST)) {
    if (!(name in next)) continue;
    Reflect.set(next, now, Reflect.get(next, name));
    Reflect.deleteProperty(next, name);
  }
  return next;
}

export const jsx: typeof own = (type, props, key) => own(type, propsOf(type, props), key);
export const jsxs: typeof ownAll = (type, props, key) => ownAll(type, propsOf(type, props), key);
export const jsxDEV: typeof ownDev = (type, props, key) => ownDev(type, propsOf(type, props), key);
export { Fragment } from 'hono/jsx/jsx-runtime';
