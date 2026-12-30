/**
 * Takes the server's half out of a module of a TanStack Start app, as Storybook's framework does
 * (`@storybook/tanstack-react`, src/plugins/server-code-elimination.ts): Start's own compiler, which
 * normally turns it into calls to the server, is not part of the catalog.
 *
 * - `createServerFn().handler(fn)`: `fn` becomes a spy, so the code it called is not bundled; a story
 *   gives the answer with `mocked(getUser).mockResolvedValue(...)`.
 * - `createServerOnlyFn(fn)` and the `.server()` of `createIsomorphicFn()`: a spy.
 * - `createClientOnlyFn(fn)` and `.client(fn)`: a spy that runs `fn`.
 * - `createMiddleware().server(...)` / `.inputValidator(...)`: dropped.
 * - `server: { handlers }` of a route: dropped.
 *
 * What nothing reads afterwards (helpers, imports of server packages) goes too.
 */
import { ownPath } from '../../../shared/ownPaths';
import {
  child,
  nameOf,
  type Node,
  nodes,
  removeDeadCode,
  type Span,
  walk,
} from '../../plugins/ast';
import { Edits, listItem } from '../../plugins/edits';

const ROUTE_FACTORIES = new Set([
  'createFileRoute',
  'createRootRoute',
  'createRootRouteWithContext',
  'createRoute',
]);

/** A cheap test that spares most modules the parsing. */
export const MAY_HAVE_SERVER_CODE =
  /\b(?:createServerFn|createMiddleware|createIsomorphicFn|createServerOnlyFn|createClientOnlyFn|createFileRoute|createRootRoute|createRootRouteWithContext|createRoute)\b/u;

const SPY = '__soroe_fn';

/** Local names of what the module imports from TanStack packages → the names they are exported by. */
function tanstackImports(root: Node): Map<string, string> {
  const imports = new Map<string, string>();
  nodes(root, 'body').forEach((statement) => {
    if (statement.type !== 'ImportDeclaration') return;
    if (!(nameOf(child(statement, 'source')) ?? '').includes('@tanstack/')) return;
    nodes(statement, 'specifiers').forEach((specifier) => {
      const local = nameOf(child(specifier, 'local'));
      const imported = nameOf(child(specifier, 'imported'));
      if (specifier.type === 'ImportSpecifier' && local !== undefined && imported !== undefined)
        imports.set(local, imported);
    });
  });
  return imports;
}

const calleeOf = (call: Node): Node | undefined => child(call, 'callee');

/** `a` of `a().b().c()`: the call a chain of methods starts with. */
function chainRoot(call: Node): string | undefined {
  let current: Node | undefined = call;
  // oxlint-disable-next-line no-restricted-syntax -- goes back call by call to the start of the chain
  while (current !== undefined) {
    const callee = calleeOf(current);
    if (callee?.type === 'Identifier') return nameOf(callee);
    const object = callee?.type === 'MemberExpression' ? child(callee, 'object') : undefined;
    current = object?.type === 'CallExpression' ? object : undefined;
  }
  return undefined;
}

function methodName(call: Node): string | undefined {
  const callee = calleeOf(call);
  const property = callee?.type === 'MemberExpression' ? child(callee, 'property') : undefined;
  return property?.type === 'Identifier' ? nameOf(property) : undefined;
}

/** The options object of `createFileRoute('/x')({...})` or `createRoute({...})`. */
function routeOptions(call: Node, factory: (name: string | undefined) => string): Node | undefined {
  const callee = calleeOf(call);
  const named =
    callee?.type === 'Identifier'
      ? callee
      : callee?.type === 'CallExpression'
        ? calleeOf(callee)
        : undefined;
  if (named?.type !== 'Identifier' || !ROUTE_FACTORIES.has(factory(nameOf(named))))
    return undefined;
  const [options] = nodes(call, 'arguments');
  return options?.type === 'ObjectExpression' ? options : undefined;
}

const isServerOption = (property: Node): boolean =>
  property.type === 'Property' &&
  property['method'] !== true &&
  property['computed'] !== true &&
  nameOf(child(property, 'key')) === 'server';

/** The first argument of a call, when it is one expression. */
function first(call: Node): Node | undefined {
  const [argument] = nodes(call, 'arguments');
  return argument === undefined || argument.type === 'SpreadElement' ? undefined : argument;
}

/** The module `code` without its server code; undefined when it has none. */
export function withoutServerCode(code: string, root: Node): string | undefined {
  const edits = new Edits(code);
  const imports = tanstackImports(root);
  const factory = (name: string | undefined): string => imports.get(name ?? '') ?? name ?? '';
  const made = { spies: false };
  const spy = (span: Span): void => {
    made.spies = true;
    edits.replace(span, `${SPY}()`);
  };
  const spyAround = (call: Node, inner: Node): void => {
    made.spies = true;
    edits.replace({ start: call.start, end: inner.start }, `${SPY}(`);
    edits.replace({ start: inner.end, end: call.end }, ')');
  };

  walk(root, (node, parent) => {
    if (edits.isGone(node)) return false;
    if (node.type !== 'CallExpression') return undefined;
    const options = routeOptions(node, factory);
    if (options !== undefined) {
      const properties = nodes(options, 'properties');
      properties
        .filter((p) => isServerOption(p))
        .forEach((property) => {
          edits.remove(listItem(properties, property));
        });
    }
    const callee = calleeOf(node);
    const direct = callee?.type === 'Identifier' ? factory(nameOf(callee)) : undefined;
    if (direct === 'createServerOnlyFn') {
      spy(node);
      return false;
    }
    const inner = first(node);
    if (direct === 'createClientOnlyFn') {
      if (inner !== undefined) spyAround(node, inner);
      return undefined;
    }
    const method = methodName(node);
    const start = method === undefined ? undefined : factory(chainRoot(node));
    if (start === 'createServerFn' && method === 'handler') {
      if (inner !== undefined) spy(inner);
      return undefined;
    }
    if (start === 'createMiddleware' && (method === 'server' || method === 'inputValidator')) {
      const object = child(calleeOf(node), 'object');
      if (object !== undefined) edits.remove({ start: object.end, end: node.end });
      return undefined;
    }
    if (start !== 'createIsomorphicFn') return undefined;
    if (method === 'client' && inner !== undefined) spyAround(node, inner);
    // `.server(fn)` at the end of the chain: the whole value is the server's
    const chained = parent?.type === 'MemberExpression' && parent['object'] === node;
    if (method === 'server' && !chained) {
      spy(node);
      return false;
    }
    return undefined;
  });

  if (!edits.changed) return undefined;
  removeDeadCode(root, edits);
  if (made.spies)
    edits.append(
      `import { fn as ${SPY} } from ${JSON.stringify(ownPath('#internal/story/testing/spy'))};`,
    );
  return edits.toString();
}
