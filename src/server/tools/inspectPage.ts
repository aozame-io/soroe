/**
 * What `soroe tools inspect` reads from the preview page: the story's HTML, indented, and its
 * accessibility tree (from Chrome's, through the DevTools Protocol), as text for an agent.
 */
import { boolean, object, optional, unknown, type InferOutput } from '#vendor/valibot.js';

import { listOf } from '../../shared/model/lists';
import { Word } from '../../shared/model/names';

/** Characters of HTML printed at most; a longer page is cut with a note. */
export const MAX_HTML = 40_000;

/**
 * Runs in the page: the story's HTML (the children of #storybook-root, then what the story put
 * next to it in <body>, such as a dialog), one element per line, indented. soroe's own elements,
 * scripts, styles and comments are left out; an element with only short text stays on one line.
 */
export const STORY_HTML = `(() => {
  const OWN = new Set(['storybook-root', 'docs-root', 'error-display', 'storybook-highlights-root', 'scripts-root']);
  const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE', 'NOSCRIPT']);
  const VOID = new Set(['AREA', 'BASE', 'BR', 'COL', 'EMBED', 'HR', 'IMG', 'INPUT', 'LINK', 'META', 'SOURCE', 'TRACK', 'WBR']);
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const attr = (name, value) => value === '' ? ' ' + name : ' ' + name + '="' + value.replace(/"/g, '&quot;') + '"';
  // a form field shows what it holds now (its value and checked state), not its initial attributes
  const FIELD = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
  const attrs = (el) => {
    const field = FIELD.has(el.tagName);
    const own = [...el.attributes].filter((a) => !field || (a.name !== 'value' && a.name !== 'checked'));
    const now = field ? [...(el.value ? [['value', el.value]] : []), ...(el.checked ? [['checked', '']] : [])] : [];
    return [...own.map((a) => attr(a.name, a.value)), ...now.map(([n, v]) => attr(n, v))].join('');
  };
  const lines = [];
  const walk = (node, depth) => {
    const pad = '  '.repeat(depth);
    if (node.nodeType === 3) {
      const text = node.textContent.replace(/\\s+/g, ' ').trim();
      if (text !== '') lines.push(pad + esc(text));
      return;
    }
    if (node.nodeType !== 1 || SKIP.has(node.tagName)) return;
    const tag = node.tagName.toLowerCase();
    const open = '<' + tag + attrs(node) + '>';
    if (VOID.has(node.tagName)) { lines.push(pad + open); return; }
    const kids = [...(node.shadowRoot ? node.shadowRoot.childNodes : []), ...node.childNodes];
    const onlyText = kids.every((k) => k.nodeType === 3 || k.nodeType === 8);
    const text = node.textContent.replace(/\\s+/g, ' ').trim();
    if (onlyText && text.length <= 80) { lines.push(pad + open + esc(text) + '</' + tag + '>'); return; }
    lines.push(pad + open);
    if (node.shadowRoot) lines.push(pad + '  #shadow-root');
    for (const k of kids) walk(k, depth + 1);
    lines.push(pad + '</' + tag + '>');
  };
  const root = document.getElementById('storybook-root');
  if (root) for (const k of root.childNodes) walk(k, 0);
  for (const el of document.body.children) if (!OWN.has(el.id) && !SKIP.has(el.tagName) && !el.hidden) walk(el, 0);
  return lines.join('\\n');
})()`;

/** The value of a role or a state is text, a number or a boolean; others are not printed. */
const AxValueModel = object({ value: optional(unknown()) });
type AxValue = InferOutput<typeof AxValueModel>;

const AxNodeModel = object({
  nodeId: Word,
  ignored: optional(boolean()),
  role: optional(AxValueModel),
  name: optional(AxValueModel),
  value: optional(AxValueModel),
  properties: optional(listOf(object({ name: Word, value: AxValueModel }))),
  childIds: optional(listOf(Word)),
});
type AxNode = InferOutput<typeof AxNodeModel>;

/** Chrome's answer to `Accessibility.getFullAXTree`. */
export const AxTree = object({ nodes: listOf(AxNodeModel) });

/** States worth printing next to a role, as `[name=value]` (or `[name]` for true). */
const STATES = [
  'level',
  'checked',
  'pressed',
  'expanded',
  'selected',
  'disabled',
  'required',
  'invalid',
  'readonly',
  'modal',
] as const;
/** Roles that only group others: printed only when they have a name. */
const PLAIN = new Set([
  'generic',
  'none',
  'presentation',
  'InlineTextBox',
  'LineBreak',
  'LabelText',
]);

const text = (v: AxValue | undefined): string =>
  typeof v?.value === 'string' || typeof v?.value === 'number' ? String(v.value) : '';

function states(node: AxNode): string {
  const out: string[] = [];
  STATES.forEach((key) => {
    const found = node.properties?.find((p) => p.name === key);
    const v = found?.value.value;
    if (v === true || v === 'true') out.push(key);
    else if ((typeof v === 'string' && v !== 'false') || typeof v === 'number')
      out.push(`${key}=${String(v)}`);
  });
  return out.map((s) => ` [${s}]`).join('');
}

/**
 * The tree as an indented list (`- button "Save" [disabled]`), from the page root. Ignored nodes
 * and nameless groups are left out (their children move up); text is printed when it adds to the
 * name of its parent.
 */
export function formatAxTree(nodes: AxNode[]): string {
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const lines: string[] = [];
  const walk = (node: AxNode, depth: number, parentName: string): void => {
    const role = text(node.role);
    const name = text(node.name).replaceAll(/\s+/gu, ' ').trim();
    const skip = node.ignored === true || PLAIN.has(role) || role === 'RootWebArea' || role === '';
    const shown = !(skip || (role === 'StaticText' && (name === '' || parentName.includes(name))));
    if (shown) {
      const label = role === 'StaticText' ? 'text' : role;
      const value = text(node.value);
      lines.push(
        `${'  '.repeat(depth)}- ${label}${name === '' ? '' : ` ${JSON.stringify(name)}`}${states(node)}${value === '' || value === name ? '' : `: ${JSON.stringify(value)}`}`,
      );
    }
    (node.childIds ?? []).forEach((id) => {
      const child = byId.get(id);
      if (child !== undefined) walk(child, shown ? depth + 1 : depth, shown ? name : parentName);
    });
  };
  const root = nodes.find((n) => text(n.role) === 'RootWebArea') ?? nodes[0];
  if (root !== undefined) walk(root, 0, '');
  return lines.join('\n');
}
