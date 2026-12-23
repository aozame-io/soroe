/**
 * The text of the stories in the language of the toolbar. The stories are written in English, as an
 * app would be, and stay that way in "Show code": here Preact gets the words of stories/wordsJa.ts
 * instead. React has react/jsx-runtime.ts for it.
 */
import { options, type VNode } from 'preact';

import { elementInWords } from './stories/inWords';

// oxlint-disable-next-line typescript/unbound-method -- a hook of Preact, which has no `this`
const { vnode: before } = options;
options.vnode = (vnode: VNode) => {
  // A text has no type, and a string as its props: its parent has given it already
  if (typeof vnode.props === 'object')
    Object.assign(vnode.props, elementInWords(vnode.type, vnode.props));
  before?.(vnode);
};
