/**
 * A custom element with a story's args, for Lit: which part of the element an arg sets (Storybook
 * 11's keys: `--color`, `header-slot`, `base-part`, `loading-state`, `change-event`, `label-attr`),
 * and the element as a Lit template with those args written out. The renderer and the static
 * snippets of the components manifest share both.
 */

export type ArgTarget =
  | { kind: 'css' | 'attribute' | 'event' | 'method' | 'slot' | 'part' | 'state'; name: string }
  | { kind: 'value'; name: string };

const KINDS = ['attribute', 'event', 'method', 'slot', 'part', 'state'] as const;
const SUFFIX = /^(?<name>.+)-(?<kind>attr|event|method|slot|part|state)$/u;

/** What an arg's key says it sets. */
export function argTarget(key: string): ArgTarget {
  if (key.startsWith('--')) return { kind: 'css', name: key };
  const g = SUFFIX.exec(key)?.groups;
  const name = g?.['name'] ?? key;
  const kind = KINDS.find((k) => k.startsWith(g?.['kind'] ?? ' '));
  return kind === undefined ? { kind: 'value', name: key } : { kind, name };
}

/** `onClick` → `click`: an arg that listens when it is a function. */
export const listenerEvent = (key: string): string | undefined =>
  /^on[A-Z]/u.test(key) ? `${key.charAt(2).toLowerCase()}${key.slice(3)}` : undefined;

/** The style rule a part's or a state's arg stands for (`my-el::part(base) { color: red }`). */
export const hookRule = (tag: string, target: ArgTarget, css: string): string =>
  `${tag}${target.kind === 'part' ? '::part' : ':state'}(${target.name}) { ${css} }`;

export type Primitive = string | number | boolean | null | undefined;

/** An arg as JavaScript source, with its value when that is a plain one. */
export type MarkupArg = { key: string; text: string; value?: { of: Primitive } | undefined };

/** The attribute that sets an arg's property (`maxCount` → `max-count`), if there is one. */
export type AttributeName = (key: string) => string | undefined;

/** Prettier's default line width, which Storybook's snippets are formatted to. */
const WIDTH = 80;

const inTemplate = (text: string): string => text.replaceAll(/[\\`]|\$\{/gu, (c) => `\\${c}`);
const attributeText = (text: string): string =>
  inTemplate(text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;'));

const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/iu;

/** The top-level nodes of a piece of HTML. */
function topLevelNodes(html: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  const close = (end: number): void => {
    const node = html.slice(start, end).trim();
    if (node !== '') out.push(node);
    start = end;
  };
  [
    ...html.matchAll(
      /<!--[\s\S]*?-->|<(?<end>\/)?(?<tag>[a-z][^\s/>]*)(?:"[^"]*"|'[^']*'|[^'">])*>/giu,
    ),
  ].forEach((m) => {
    const tag = m.groups?.['tag'];
    if (tag === undefined) return;
    if (m.groups?.['end'] === undefined) {
      if (depth === 0) close(m.index);
      if (!m[0].endsWith('/>') && !VOID.test(tag)) depth += 1;
    } else {
      depth -= 1;
    }
    if (depth <= 0) {
      depth = 0;
      close(m.index + m[0].length);
    }
  });
  close(html.length);
  return out;
}

/** A slot's content, one line of the snippet each. */
function slotLines(name: string, arg: MarkupArg): string[] {
  if (arg.value === undefined) {
    const html = `\${unsafeHTML(String(${arg.text} ?? ''))}`;
    return [name === 'default' ? html : `<span slot="${name}">${html}</span>`];
  }
  const html = String(arg.value.of);
  const nodes = topLevelNodes(html);
  if (name === 'default') {
    // text next to elements stays on their line
    return nodes.some((n) => !n.startsWith('<'))
      ? [inTemplate(html.replaceAll(/\s+/gu, ' ').trim())]
      : nodes.map(inTemplate);
  }
  return nodes.map((node) =>
    node.startsWith('<')
      ? inTemplate(node).replace(/^<[^\s/>]+/u, (open) => `${open} slot="${name}"`)
      : `<span slot="${name}">${inTemplate(node)}</span>`,
  );
}

/** Text, or elements with text beside them (not elements alone). */
const isText = (line: string): boolean => topLevelNodes(line).some((n) => !n.startsWith('<'));

const isUnset = (arg: MarkupArg): boolean =>
  arg.value !== undefined && (arg.value.of === undefined || arg.value.of === null);

function attribute(name: string, value: Primitive): string[] {
  if (value === false || value === undefined || value === null) return [];
  return [value === true ? name : `${name}="${attributeText(String(value))}"`];
}

/** `` html`<my-el label="Save" .items=${[1]} @change=${fn()}></my-el>` `` */
export function litMarkup(tag: string, args: MarkupArg[], attributeName: AttributeName): string {
  const attributes: string[] = [];
  const css: string[] = [];
  const properties: string[] = [];
  const listeners: string[] = [];
  const slots: { name: string; lines: string[] }[] = [];
  const rules: string[] = [];
  args.forEach((arg) => {
    if (isUnset(arg)) return;
    const { key, text, value } = arg;
    const plain = value === undefined ? `\${${text}}` : inTemplate(String(value.of));
    const name = attributeName(key);
    const target: ArgTarget = name === undefined ? argTarget(key) : { kind: 'attribute', name };
    switch (target.kind) {
      case 'attribute': {
        if (value !== undefined) attributes.push(...attribute(target.name, value.of));
        // the property behind it takes any value
        else if (name !== undefined && !key.includes('-')) attributes.push(`.${key}=\${${text}}`);
        else attributes.push(`${target.name}=\${${text}}`);
        break;
      }
      case 'css': {
        if (plain !== '') css.push(`${key}: ${plain};`);
        break;
      }
      case 'event': {
        listeners.push(`@${target.name}=\${${text}}`);
        break;
      }
      case 'slot': {
        slots.push({ name: target.name, lines: slotLines(target.name, arg) });
        break;
      }
      case 'part':
      case 'state': {
        if (plain !== '') rules.push(hookRule(tag, target, plain));
        break;
      }
      case 'method': {
        break;
      }
      case 'value': {
        const event = value === undefined ? listenerEvent(key) : undefined;
        if (event === undefined) properties.push(`.${key}=\${${text}}`);
        else listeners.push(`@${event}=\${${text}}`);
      }
    }
  });
  const all = [
    ...attributes,
    ...(css.length === 0 ? [] : [`style="${css.join(' ').replaceAll('"', '&quot;')}"`]),
    ...properties,
    ...listeners,
  ];
  const nodes = [
    ...slots.filter((s) => s.name === 'default'),
    ...slots.filter((s) => s.name !== 'default'),
  ];
  const style = rules.length === 0 ? [] : ['<style>', ...rules.map((r) => `  ${r}`), '</style>'];
  return `html\`${[
    ...style,
    ...element(
      tag,
      all,
      nodes.flatMap((s) => s.lines),
    ),
  ].join('\n')}\``;
}

/** The element on one line, or with one attribute or one piece of its content a line. */
function element(tag: string, attributes: string[], content: string[]): string[] {
  const open = `<${[tag, ...attributes].join(' ')}>`;
  // one attribute stays beside the tag whatever its length, as Storybook prints it
  const broken = attributes.length > 1 && (open.length > WIDTH || open.includes('\n'));
  const start = broken ? [`<${tag}`, ...attributes.map((a) => `  ${a}`), '>'] : [open];
  const [first = ''] = content;
  const beside =
    content.length === 0 ||
    (content.length === 1 &&
      isText(first) &&
      !broken &&
      open.length + first.length + tag.length + 3 <= WIDTH);
  if (beside) return [...start.slice(0, -1), `${start.at(-1) ?? ''}${first}</${tag}>`];
  return [...start, ...content.map((c) => `  ${c}`), `</${tag}>`];
}
