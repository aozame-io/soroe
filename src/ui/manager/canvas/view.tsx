/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** What Soroe's Preact screens share. The parts they are built from are the design system's (`#ui/jsx`). */
import type { ComponentChildren } from '#preact';

import type { Content, OwnView } from '../registry';
import { showNode } from './pressedNode';

/** A node made outside Preact, such as an addon's label, in an element of its own (without a box unless it has a class). */
export function Dom({ node, class: name }: { node: Node; class?: string | undefined }) {
  return (
    <span
      class={name}
      style={name === undefined ? 'display:contents' : undefined}
      ref={(el) => {
        if (el !== null) showNode(el, node);
      }}
    />
  );
}

/** What an addon or one of Soroe's own panels and tools gave to show: a node, or something Preact draws. */
export function Shown({ content }: { content: Content | OwnView }) {
  // `OwnView` is a Preact element under a name that hides its type
  return content instanceof Node ? <Dom node={content} /> : (content as ComponentChildren);
}
