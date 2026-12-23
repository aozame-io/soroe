/** The JSX of a screen, for the page of an app. */
import type { LoadedStory } from '@soroe/soroe/preview-api';

import { layoutElement } from './layouts';
import type { Props, ScreenNode } from './tree';

const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' &&
  value !== null &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

/** A value as code. What cannot be written (an element, a class instance) becomes a comment. */
function valueCode(value: unknown): string {
  if (typeof value === 'function') return '() => {}';
  if (value instanceof Date) return `new Date(${JSON.stringify(value)})`;
  if (Array.isArray(value)) return `[${value.map((v) => valueCode(v)).join(', ')}]`;
  if (isPlain(value) && !('$$typeof' in value) && !('__v' in value)) {
    const entries = Object.entries(value).map(([key, v]) => {
      const name = /^[A-Za-z_$][\w$]*$/u.test(key) ? key : JSON.stringify(key);
      return `${name}: ${valueCode(v)}`;
    });
    return entries.length === 0 ? '{}' : `{ ${entries.join(', ')} }`;
  }
  if (typeof value === 'object' && value !== null) return 'undefined /* set in the story */';
  return typeof value === 'bigint'
    ? `${String(value)}n`
    : value === undefined
      ? 'undefined'
      : JSON.stringify(value);
}

const isBareText = (text: string): boolean => /^[^"&\\\n]*$/u.test(text);

function propCode([name, value]: [string, unknown]): string {
  if (value === true) return name;
  if (typeof value === 'string' && isBareText(value)) return `${name}="${value}"`;
  return `${name}={${valueCode(value)}}`;
}

/** Text between tags. */
const textCode = (text: string): string =>
  /^[^\s{}<>&](?:[^{}<>&\n]*[^\s{}<>&])?$/u.test(text) ? text : `{${JSON.stringify(text)}}`;

/** The name of a component: its file's, as `title` has it; a bundler may have changed its own. */
export function nameOf({ title, component }: Pick<LoadedStory, 'component' | 'title'>): string {
  const last = title.split('/').at(-1)?.replaceAll(/\s/gu, '') ?? '';
  if (/^[A-Z][\w$]*$/u.test(last)) return last;
  if (typeof component === 'string') return component;
  const own: unknown =
    typeof component === 'function'
      ? component.name
      : typeof component === 'object' && component !== null
        ? Reflect.get(component, 'name')
        : undefined;
  return typeof own === 'string' && own !== '' ? own : 'Component';
}

function element(tag: string, props: Props, inner: string[], pad: string): string {
  const list = Object.entries(props)
    .filter(([, value]) => value !== undefined)
    .map((prop) => propCode(prop));
  const long = pad.length + tag.length + list.join(' ').length > 90;
  const attributes = long
    ? `${list.map((p) => `\n${pad}  ${p}`).join('')}\n${pad}`
    : list.map((p) => ` ${p}`).join('');
  if (inner.length === 0) return `${pad}<${tag}${attributes}${long ? '' : ' '}/>`;
  return `${pad}<${tag}${attributes}>\n${inner.join('\n')}\n${pad}</${tag}>`;
}

export function codeOf(
  node: ScreenNode,
  stories: Readonly<Record<string, LoadedStory>>,
  pad = '',
): string {
  const inner = node.children.map((child) => codeOf(child, stories, `${pad}  `));
  if ('layout' in node.part) {
    const { tag, style, text } = layoutElement(node.part.layout, node.props);
    if (text !== undefined) return `${pad}<${tag}>${textCode(text)}</${tag}>`;
    return element(tag, { style }, inner, pad);
  }
  const story = stories[node.part.story];
  if (story === undefined) return `${pad}{/* There is no story "${node.part.story}" */}`;
  if (story.customRender) return `${pad}{/* The story ${story.title}: ${story.name} */}`;
  const { children, ...props }: Props = { ...story.args, ...node.props };
  if (inner.length === 0 && children !== undefined)
    inner.push(
      typeof children === 'string'
        ? `${pad}  ${textCode(children)}`
        : `${pad}  {${valueCode(children)}}`,
    );
  return element(nameOf(story), props, inner, pad);
}
