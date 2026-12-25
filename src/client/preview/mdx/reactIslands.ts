/**
 * React on MDX docs pages, as on Storybook's (where the whole docs page is React).
 *
 * soroe builds MDX pages as DOM, so they work without React. A project that brings its own React
 * doc blocks (components that call `useOf`, a `parameters.docs.container`, `docs.components`)
 * imports Storybook's blocks from its own files; that import (./reactBlocks.ts) loads this module,
 * and from then on every component on the page that is not a soroe block renders with the
 * project's React, in place:
 *
 * - a component used in the MDX gets its own React root, rendered synchronously, so the stories it
 *   shows are mounted with the page's other stories;
 * - inside React, a component may still be written for the MDX runtime (an `export const` in an
 *   `.mdx` file returns DOM): its DOM is put into the React tree, and React components it uses
 *   render through portals into the same tree.
 */
import {
  createElement,
  Fragment,
  type ComponentType,
  type FunctionComponent,
  type ReactNode,
} from 'react';
import { createPortal, flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';

import { setIslands } from '../../mdx/jsx-runtime';

type Props = Record<string, unknown>;
type Pending = { el: HTMLElement; type: unknown; props: Props };

/** Components met while a component written for the MDX runtime runs inside React. */
let collecting: Pending[] | undefined;
const roots = new Set<Root>();

/** DOM built outside React (doc blocks, MDX) inside a React tree. */
export function DomNode({ node }: { node: Node }): ReactNode {
  return createElement('span', {
    'data-soroe-mdx-dom': '',
    style: { display: 'contents' },
    ref: (el: HTMLElement | null) => {
      if (el !== null && node.parentNode !== el) el.replaceChildren(node);
    },
  });
}

const adapters = new WeakMap<object, FunctionComponent<Props>>();

/**
 * A plain function component, called by React (so its hooks work). What it returns may be DOM
 * (a component written for the MDX runtime) or React elements.
 */
function adapter(type: (props: Props) => unknown): FunctionComponent<Props> {
  const known = adapters.get(type);
  if (known !== undefined) return known;
  function Adapted(props: Props): ReactNode {
    const outer = collecting;
    const pending: Pending[] = [];
    collecting = pending;
    let out: unknown;
    try {
      out = type(props);
    } finally {
      collecting = outer;
    }
    return createElement(Fragment, null, reactChildren(out), ...pending.map(portal));
  }
  Adapted.displayName = type.name;
  adapters.set(type, Adapted);
  return Adapted;
}

const isClass = (type: unknown): boolean =>
  typeof type === 'function' && isClassPrototype(Reflect.get(type, 'prototype'));
const isClassPrototype = (p: unknown): boolean =>
  typeof p === 'object' && p !== null && 'isReactComponent' in p;

function element(type: unknown, props: Props): ReactNode {
  const { children, ...rest } = props;
  const resolved =
    typeof type === 'function' && !isClass(type)
      ? // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- MDX の部品は props を 1 つ受け取る関数
        adapter(type as (props: Props) => unknown)
      : // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- クラス・memo・forwardRef は React に任せる
        (type as ComponentType<Props>);
  return createElement(resolved, rest, reactChildren(children));
}

/** MDX hands children already built as DOM (alone or in arrays); React children pass through. */
function reactChildren(children: unknown): ReactNode {
  if (children instanceof Node) return createElement(DomNode, { node: children });
  if (Array.isArray(children))
    return children.map((c: unknown, i) =>
      c instanceof Node ? createElement(DomNode, { node: c, key: i }) : reactChildren(c),
    );
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 残りは文字列か React が作ったもの
  return children as ReactNode;
}

function portal(p: Pending, i: number): ReactNode {
  return createPortal(element(p.type, p.props), p.el, String(i));
}

function host(): HTMLElement {
  const el = document.createElement('span');
  el.dataset['mdxComponent'] = '';
  el.style.display = 'contents';
  return el;
}

function reportError(error: unknown, info: { componentStack?: string | undefined }): void {
  console.error('[soroe] a React component on the docs page failed:', error, info.componentStack);
}

function renderNow(el: HTMLElement, node: ReactNode): void {
  const root = createRoot(el, { onUncaughtError: reportError });
  roots.add(root);
  // Synchronously, so the stories on the component are mounted with the page's other stories
  // oxlint-disable-next-line node/no-sync -- react-dom の API 名（Node の同期 I/O ではない）
  flushSync(() => {
    root.render(node);
  });
}

setIslands({
  render(type, props) {
    const el = host();
    if (collecting === undefined) renderNow(el, element(type, props));
    else collecting.push({ el, type, props });
    return el;
  },
  container(type, context, page, el) {
    // Not flushSync: a container often suspends (Storybook projects load it with React.lazy), and
    // React fails a lazy component that suspends inside flushSync. The page waits until it is in.
    const root = createRoot(el, { onUncaughtError: reportError });
    roots.add(root);
    root.render(element(type, { context, children: page }));
    return new Promise<void>((resolve) => {
      const check = (): void => {
        if (page.isConnected) resolve();
        else requestAnimationFrame(check);
      };
      check();
    });
  },
  cleanup() {
    roots.forEach((root) => {
      root.unmount();
    });
    roots.clear();
  },
});
