/** Reading Svelte's AST (and the ESTree in it) without trusting its shape. */
import { isRecord } from '../../shared/guards';

export type Range = { start: number; end: number };
/** A node of Svelte's AST, or of the ESTree in it. */
export type Node = Record<string, unknown> & Range & { type: string };

export function isNode(v: unknown): v is Node {
  return (
    isRecord(v) &&
    typeof v['type'] === 'string' &&
    typeof v['start'] === 'number' &&
    typeof v['end'] === 'number'
  );
}

export function child(node: Node | undefined, key: string): Node | undefined {
  const value = node?.[key];
  return isNode(value) ? value : undefined;
}

export function nodes(value: unknown): Node[] {
  return Array.isArray(value) ? value.filter((v) => isNode(v)) : [];
}

/** Nodes of a fragment (`Root.fragment`, `Component.fragment`, `SnippetBlock.body`). */
export function fragment(value: unknown): Node[] {
  return isRecord(value) ? nodes(value['nodes']) : [];
}

export const nameOf = (node: Node | undefined): string | undefined =>
  node?.type === 'Identifier' && typeof node['name'] === 'string' ? node['name'] : undefined;

export function stringOf(node: Node | undefined): string | undefined {
  return node?.type === 'Literal' && typeof node['value'] === 'string' ? node['value'] : undefined;
}

const TYPED = new Set([
  'TSSatisfiesExpression',
  'TSAsExpression',
  'TSNonNullExpression',
  'TSInstantiationExpression',
]);

/** `x as T`, `x satisfies T`, `x!`, `x<T>` → `x`. */
export function unwrapped(node: Node | undefined): Node | undefined {
  return node !== undefined && TYPED.has(node.type) ? unwrapped(child(node, 'expression')) : node;
}

/** The name of `a.name`. */
export const memberOf = (node: Node | undefined): string | undefined =>
  node?.type === 'MemberExpression' && node['computed'] !== true
    ? nameOf(child(node, 'property'))
    : undefined;

/** `x.type<T>()` → `x`: a call that only adds types. */
export function withoutTypeCalls(node: Node | undefined): Node | undefined {
  const inner = unwrapped(node);
  const callee = inner?.type === 'CallExpression' ? child(inner, 'callee') : undefined;
  return memberOf(callee) === 'type' && nodes(inner?.['arguments']).length === 0
    ? withoutTypeCalls(child(callee, 'object'))
    : inner;
}

export function stringsOf(node: Node | undefined, what: string): string[] {
  const array = unwrapped(node);
  const items = array?.type === 'ArrayExpression' ? array['elements'] : undefined;
  if (!Array.isArray(items)) throw new Error(`${what} must be an array of string literals`);
  return items.map((item: unknown) => {
    const text = stringOf(isNode(item) ? item : undefined);
    if (text === undefined) throw new Error(`${what} must be an array of string literals`);
    return text;
  });
}

export const isBlank = (node: Node): boolean =>
  node.type === 'Text' && typeof node['data'] === 'string' && node['data'].trim() === '';

/** Removes the indentation shared by the indented lines (the `dedent` package's rule). */
export function dedent(text: string): string {
  const lines = text.split('\n');
  const indents = lines.flatMap((line) => {
    const indent = /^(?<indent>\s+)\S/u.exec(line)?.groups?.['indent'];
    return indent === undefined ? [] : [indent.length];
  });
  const shared = indents.length === 0 ? 0 : Math.min(...indents);
  return lines
    .map((line) => (/^\s/u.test(line) ? line.slice(shared) : line))
    .join('\n')
    .trim();
}

export type Attributes = Map<string, Node>;

export function attributesOf(story: Node): Attributes {
  return new Map(
    nodes(story['attributes']).flatMap((a) =>
      a.type === 'Attribute' && typeof a['name'] === 'string' ? [[a['name'], a] as const] : [],
    ),
  );
}

/** The expression of `name={expression}`. */
export function expressionOf(attribute: Node | undefined): Node | undefined {
  const value = attribute?.['value'];
  const tag = Array.isArray(value) && value.length === 1 ? (value[0] as unknown) : value;
  return isNode(tag) && tag.type === 'ExpressionTag' ? child(tag, 'expression') : undefined;
}

export function textAttribute(attributes: Attributes, name: string): string | undefined {
  const attribute = attributes.get(name);
  if (attribute === undefined) return undefined;
  const value = nodes(attribute['value']);
  const [first] = value;
  const text =
    value.length === 1 && first?.type === 'Text' && typeof first['data'] === 'string'
      ? first['data']
      : stringOf(expressionOf(attribute));
  if (text === undefined)
    throw new Error(`\`${name}\` of a <Story> must be a string literal, so that it can be indexed`);
  return text;
}

export const snippetName = (node: Node): string | undefined => nameOf(child(node, 'expression'));
