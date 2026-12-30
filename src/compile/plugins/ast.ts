/**
 * Editing a module by its syntax tree, for the transforms that take server code out (React Router's
 * route modules, TanStack Start's server functions). The project's own Vite parses: Vite 8 reads
 * TypeScript and JSX itself; for older ones the module is compiled first.
 */
import { isRecord, stringOr } from '../../shared/guards';
import type { Edits } from './edits';

export type Node = { type: string; start: number; end: number } & Record<string, unknown>;
export type Span = { start: number; end: number };
type Vite = Record<string, unknown>;

export const isNode = (value: unknown): value is Node =>
  isRecord(value) && typeof value['type'] === 'string' && typeof value['start'] === 'number';

/** The child nodes under `key`, whether it holds one or a list. */
export function nodes(node: Node | undefined, key: string): Node[] {
  const value = node?.[key];
  return (Array.isArray(value) ? value : [value]).filter((v) => isNode(v));
}

export const child = (node: Node | undefined, key: string): Node | undefined => nodes(node, key)[0];

/** The name of an identifier (or of a string, for `export { a as "b" }`). */
export const nameOf = (node: Node | undefined): string | undefined =>
  node === undefined ? undefined : stringOr(node['name'], stringOr(node['value']));

/** Calls `visit` for every node; a node whose visit returns false is not entered. */
export function walk(
  node: Node,
  visit: (node: Node, parent: Node | undefined) => boolean | undefined,
  parent?: Node,
): void {
  if (visit(node, parent) === false) return;
  Object.entries(node).forEach(([key, value]) => {
    if (key === 'parent' || value === null || typeof value !== 'object') return;
    (Array.isArray(value) ? value : [value]).forEach((one) => {
      if (isNode(one)) walk(one, visit, node);
    });
  });
}

const listLength = (value: unknown): number => (Array.isArray(value) ? value.length : 0);

const languageOf = (id: string): string =>
  /\.[cm]?(?<lang>[jt]sx?)(?:$|\?)/u.exec(id)?.groups?.['lang'] ?? 'js';

function program(vite: Vite, code: string, lang: string): Node | undefined {
  // A plain .js file may hold JSX, as in Vite
  const language = lang === 'js' ? 'jsx' : lang;
  const [parseSync, parseAst] = [vite['parseSync'], vite['parseAst']];
  try {
    // Vite 8.4 and newer: the answer has the errors next to the tree
    if (typeof parseSync === 'function') {
      const result: unknown = Reflect.apply(parseSync, undefined, [`module.${language}`, code]);
      const tree = isRecord(result) && listLength(result['errors']) === 0 ? result['program'] : 0;
      return isNode(tree) ? tree : undefined;
    }
    if (typeof parseAst !== 'function') return undefined;
    const tree: unknown = Reflect.apply(parseAst, undefined, [code, { lang: language }]);
    return isNode(tree) ? tree : undefined;
  } catch {
    return undefined;
  }
}

async function compiled(vite: Vite, code: string, lang: string): Promise<string | undefined> {
  const transform = vite['transformWithEsbuild'];
  if (typeof transform !== 'function') return undefined;
  const result: unknown = await Reflect.apply(transform, undefined, [
    code,
    `module.${lang === 'js' ? 'jsx' : lang}`,
    { sourcemap: false, jsx: 'automatic' },
  ]);
  return isRecord(result) ? stringOr(result['code']) : undefined;
}

export type Parsed = { code: string; program: Node; moduleType: string };

/** The tree of the module `id`; undefined for code that does not parse (the bundler will say why). */
export async function parseModule(
  vite: Vite,
  code: string,
  id: string,
): Promise<Parsed | undefined> {
  const lang = languageOf(id);
  const direct = program(vite, code, lang);
  if (direct !== undefined && (lang === 'js' || vite['rolldownVersion'] !== undefined))
    return { code, program: direct, moduleType: lang === 'js' ? 'jsx' : lang };
  // Vite 8 reads every language itself: what it refused does not parse
  if (vite['rolldownVersion'] !== undefined) return undefined;
  // Vite 7 and older parse plain JavaScript only
  const plain = await compiled(vite, code, lang).catch(() => undefined);
  const tree = plain === undefined ? undefined : program(vite, plain, 'js');
  return plain === undefined || tree === undefined
    ? undefined
    : { code: plain, program: tree, moduleType: 'js' };
}

const KEYED = new Set(['Property', 'MethodDefinition', 'PropertyDefinition', 'AccessorProperty']);
const DECLARES = new Set(['ImportSpecifier', 'ImportDefaultSpecifier', 'ImportNamespaceSpecifier']);

/** True for an identifier that reads a binding (not a property's name, nor an import's own names). */
function isReference(node: Node, parent: Node | undefined): boolean {
  if (node.type !== 'Identifier' && node.type !== 'JSXIdentifier') return false;
  if (parent === undefined) return true;
  if (DECLARES.has(parent.type)) return false;
  if (parent.type === 'MemberExpression' || parent.type === 'JSXMemberExpression')
    return parent['property'] !== node || parent['computed'] === true;
  if (KEYED.has(parent.type) && parent['key'] === node && parent['computed'] !== true)
    return parent['shorthand'] === true;
  if (parent.type === 'ExportSpecifier') return parent['local'] === node;
  return parent.type !== 'JSXAttribute';
}

/** Where each name is read in the module. By name alone: a shadowed name counts for the outer one too. */
export function references(root: Node): Map<string, Span[]> {
  const found = new Map<string, Span[]>();
  walk(root, (node, parent) => {
    const name = isReference(node, parent) ? nameOf(node) : undefined;
    if (name === undefined) return undefined;
    const spans = found.get(name) ?? [];
    // `{ a }` has the same identifier as key and as value
    if (!spans.some((s) => s.start === node.start && s.end === node.end)) spans.push(node);
    found.set(name, spans);
    return undefined;
  });
  return found;
}

const inside = (inner: Span, outer: Span): boolean =>
  outer.start <= inner.start && inner.end <= outer.end;

/** True for an expression that runs nothing when the module loads. */
function isPure(node: Node | undefined, declared: ReadonlySet<string>): boolean {
  if (node === undefined) return true;
  const pure = (key: string): boolean => nodes(node, key).every((n) => isPure(n, declared));
  switch (node.type) {
    case 'Identifier': {
      return declared.has(nameOf(node) ?? '');
    }
    case 'Literal':
    case 'ThisExpression':
    case 'MetaProperty':
    case 'FunctionExpression':
    case 'ArrowFunctionExpression': {
      return true;
    }
    case 'Property': {
      return (
        (node['computed'] !== true || pure('key')) && (node['method'] === true || pure('value'))
      );
    }
    case 'BinaryExpression':
    case 'LogicalExpression': {
      return pure('left') && pure('right');
    }
    case 'ArrayExpression': {
      // A hole of `[, 1]` is null in the tree
      return pure('elements') && nodes(node, 'elements').length === listLength(node['elements']);
    }
    case 'ObjectExpression': {
      return pure('properties');
    }
    case 'UnaryExpression': {
      return pure('argument');
    }
    case 'TemplateLiteral': {
      return pure('expressions');
    }
    default: {
      return false;
    }
  }
}

const bindingNames = (statement: Node): string[] =>
  statement.type === 'VariableDeclaration'
    ? nodes(statement, 'declarations').map((d) => nameOf(child(d, 'id')) ?? '')
    : [nameOf(child(statement, 'id')) ?? ''];

function declaredNames(root: Node): Set<string> {
  const names = new Set<string>();
  nodes(root, 'body').forEach((statement) => {
    const declaration = statement.type.startsWith('Export')
      ? (child(statement, 'declaration') ?? statement)
      : statement;
    if (/^(?:Variable|Function|Class)Declaration$/u.test(declaration.type))
      bindingNames(declaration).forEach((name) => {
        names.add(name);
      });
    nodes(statement, 'specifiers').forEach((specifier) => {
      if (statement.type === 'ImportDeclaration')
        names.add(nameOf(child(specifier, 'local')) ?? '');
    });
  });
  return names;
}

/**
 * Takes out what nothing reads any more after `edits`: functions and plain values of the module's
 * top level, and the imports only they used. Repeats until nothing changes, as one removal frees
 * the next.
 */
export function removeDeadCode(root: Node, edits: Edits): void {
  const found = references(root);
  const declared = declaredNames(root);
  const isLive = (name: string, own: Span): boolean =>
    (found.get(name) ?? []).some((span) => !edits.isGone(span) && !inside(span, own));
  const dead = new Set<Node>();
  // oxlint-disable-next-line no-restricted-syntax -- what is taken away can leave other code unread: repeats until nothing changes
  for (let changed = true; changed;) {
    changed = false;
    nodes(root, 'body').forEach((statement) => {
      if (edits.isGone(statement)) return;
      const unread =
        statement.type === 'FunctionDeclaration'
          ? !isLive(nameOf(child(statement, 'id')) ?? '', statement)
          : statement.type === 'VariableDeclaration' &&
            nodes(statement, 'declarations').every(
              (d) =>
                child(d, 'id')?.type === 'Identifier' &&
                !isLive(nameOf(child(d, 'id')) ?? '', statement) &&
                isPure(child(d, 'init'), declared),
            );
      if (unread) {
        edits.remove(statement);
        changed = true;
      }
    });
    nodes(root, 'body').forEach((statement) => {
      if (statement.type !== 'ImportDeclaration' || edits.isGone(statement)) return;
      const specifiers = nodes(statement, 'specifiers').filter((s) => !dead.has(s));
      const unread = specifiers.filter((s) => !isLive(nameOf(child(s, 'local')) ?? '', statement));
      // An import without names is there for what it does
      if (specifiers.length === 0 || unread.length === 0) return;
      changed = true;
      unread.forEach((specifier) => {
        dead.add(specifier);
      });
      if (unread.length === specifiers.length) {
        edits.remove(statement);
        return;
      }
      const live = specifiers.filter((s) => !unread.includes(s));
      const named = live.filter((s) => s.type === 'ImportSpecifier').map((s) => edits.source(s));
      const clause = [
        ...live.filter((s) => s.type !== 'ImportSpecifier').map((s) => edits.source(s)),
        ...(named.length > 0 ? [`{ ${named.join(', ')} }`] : []),
      ].join(', ');
      const source = child(statement, 'source') ?? statement;
      edits.replace(
        { start: statement.start, end: source.start },
        `import ${statement['importKind'] === 'type' ? 'type ' : ''}${clause} from `,
      );
    });
  }
}

export type Exports = { named: string[]; hasDefault: boolean };

/** The names a module exports (`export *` is not followed). */
export function exportsOf(root: Node): Exports {
  const named = new Set<string>();
  let hasDefault = false;
  nodes(root, 'body').forEach((statement) => {
    if (statement.type === 'ExportDefaultDeclaration') hasDefault = true;
    if (statement.type !== 'ExportNamedDeclaration' || statement['exportKind'] === 'type') return;
    const declaration = child(statement, 'declaration');
    if (declaration !== undefined && !declaration.type.startsWith('TS'))
      bindingNames(declaration).forEach((name) => {
        named.add(name);
      });
    nodes(statement, 'specifiers').forEach((specifier) => {
      const name = nameOf(child(specifier, 'exported'));
      if (name === 'default') hasDefault = true;
      else if (name !== undefined && specifier['exportKind'] !== 'type') named.add(name);
    });
  });
  named.delete('');
  return { named: [...named], hasDefault };
}
