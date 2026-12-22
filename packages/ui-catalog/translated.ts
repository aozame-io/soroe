/**
 * The text of the stories in the language of the toolbar. The stories are written in English, as an
 * app would be, and stay that way in "Show code": here Preact gets the words of stories/wordsJa.ts instead.
 */
import { options, type VNode } from 'preact';

import { isTranslating, translated } from './stories/language';

/** Props that hold text for people. Any other may be compared with something. */
const TEXTS =
  /^(?:children|label|title|placeholder|text|name|hint|note|description|error|message|detail|group|header|empty|unit|aria-label|alt)$/u;
/** Lists of things with such texts in them. */
const LISTS =
  /^(?:children|items|options|columns|rows|groups|commands|steps|colors|files|initial)$/u;
/** More is a list to scroll through, such as the 10,000 lines of `VirtualList`. */
const MOST = 200;

function inWords(value: unknown): unknown {
  if (typeof value === 'string') return translated(value);
  if (Array.isArray(value)) return value.length > MOST ? value : value.map((v) => inWords(v));
  // An element has been through here by itself
  return isPlain(value) ? propsInWords(value) : value;
}

const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && value.constructor === Object;

function propsInWords(props: Record<string, unknown>, host = false): Record<string, unknown> {
  const next: Record<string, unknown> = { ...props };
  for (const [name, value] of Object.entries(props)) {
    if ((typeof value === 'string' && TEXTS.test(name)) || LISTS.test(name))
      next[name] = inWords(value);
    // An `<option>` without a value has its text as the value
    else if (host && name === 'value') next[name] = inWords(value);
  }
  return next;
}

// oxlint-disable-next-line typescript/unbound-method -- a hook of Preact, which has no `this`
const { vnode: before } = options;
options.vnode = (vnode: VNode) => {
  const { type } = vnode;
  // Without a type it is a text, which its parent has given already
  if (isTranslating() && typeof type !== 'object') {
    const chosen = type === 'select' || type === 'option';
    Object.assign(vnode.props, propsInWords({ ...vnode.props }, chosen));
  }
  before?.(vnode);
};
