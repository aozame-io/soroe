/**
 * JSX runtime for compiled MDX: builds DOM nodes directly, so MDX pages work with every renderer.
 * Doc blocks return DOM. Any other component (e.g. a React component imported into the page)
 * gets a placeholder that the project's renderer mounts after the page is attached. Once the
 * project imports Storybook's doc blocks into its own React components, React renders them in
 * place instead, as on a Storybook docs page (./reactIslands.ts).
 */
import { activeScope } from './scope';

export const Fragment = Symbol.for('soroe.mdx.fragment');

const blocks = new WeakSet<object>();

/** Marks a function as a doc block: it returns DOM and is called during the MDX render. */
export function block<P>(fn: (props: P) => Node): (props: P) => Node {
  blocks.add(fn);
  return fn;
}

type Props = Record<string, unknown>;

/** React on the page, set by ./reactIslands.ts once the project's code uses Storybook's blocks. */
export type Islands = {
  /** Renders a component that is not a doc block in place; returns its element. */
  render: (type: unknown, props: Props) => Node;
  /** Renders `parameters.docs.container` around the page into `el`; resolves once the page is in. */
  container: (type: unknown, context: object, page: Node, el: HTMLElement) => Promise<void>;
  /** Unmounts what the two above rendered. */
  cleanup: () => void;
};
let islands: Islands | undefined;

export function setIslands(value: Islands | undefined): void {
  islands = value;
}

export const reactIslands = (): Islands | undefined => islands;

export function append(parent: Element | DocumentFragment, child: unknown): void {
  if (child === null || child === undefined || typeof child === 'boolean') return;
  if (Array.isArray(child)) {
    child.forEach((c) => {
      append(parent, c);
    });
  } else if (child instanceof Node) {
    parent.append(child);
  } else if (typeof child === 'string' || typeof child === 'number') {
    parent.append(String(child));
  }
}

function setProp(el: HTMLElement, key: string, value: unknown): void {
  if (key === 'children' || value === null || value === undefined || value === false) return;
  if (key === 'style' && typeof value === 'object') {
    Object.assign(el.style, value);
  } else if (key.startsWith('on') && typeof value === 'function') {
    el.addEventListener(key.slice(2).toLowerCase(), (e) => {
      Reflect.apply(value, undefined, [e]);
    });
  } else if (typeof value === 'string' || typeof value === 'number' || value === true) {
    el.setAttribute(key === 'className' ? 'class' : key, value === true ? '' : String(value));
  }
}

const HEADING = /^h[1-6]$/u;
// Elements are built from the inside out, so an SVG child cannot ask its parent for the namespace
const SVG_TAGS = new Set(
  'svg g path circle ellipse line polyline polygon rect defs use symbol text tspan textPath linearGradient radialGradient stop clipPath mask pattern marker foreignObject'.split(
    ' ',
  ),
);

function element(tag: string, props: Props): HTMLElement {
  const el = SVG_TAGS.has(tag)
    ? // An SVGElement has the same API used here (attributes, style, events, append)
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 上の注記
      (document.createElementNS('http://www.w3.org/2000/svg', tag) as unknown as HTMLElement)
    : document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    setProp(el, k, v);
  });
  append(el, props['children']);
  // Markdown headings get ids, as Storybook's MDX setup does with rehype-slug
  if (HEADING.test(tag) && el.id === '') el.id = activeScope().slugger.slug(el.textContent);
  return el;
}

export function jsx(type: unknown, props: Props): Node {
  if (type === Fragment) {
    const frag = document.createDocumentFragment();
    append(frag, props['children']);
    return frag;
  }
  if (typeof type === 'string') return element(type, props);
  if (typeof type === 'function') {
    if (blocks.has(type)) {
      const out = document.createDocumentFragment();
      append(out, Reflect.apply(type, undefined, [props]));
      return out;
    }
    if (islands !== undefined) return islands.render(type, props);
    const mount = document.createElement('span');
    mount.dataset['mdxComponent'] = '';
    activeScope().mountComponent(mount, () => Reflect.apply(type, undefined, [props]));
    return mount;
  }
  // React.memo / forwardRef / lazy components are objects
  if (islands !== undefined && typeof type === 'object' && type !== null)
    return islands.render(type, props);
  throw new TypeError(`Unsupported JSX element type in MDX: ${String(type)}`);
}

/** Same as `jsx`; the compiler uses it for elements with several children. */
export function jsxs(type: unknown, props: Props): Node {
  return jsx(type, props);
}
