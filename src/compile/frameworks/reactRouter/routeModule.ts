/**
 * A route module of React Router's framework mode, as the browser gets it from React Router's own
 * Vite plugin (`@react-router/dev`, vite/remove-exports.ts and vite/with-props.ts): the exports that
 * only the server runs are taken out with the code only they used, and the component exports get
 * `loaderData`, `actionData`, `params` and `matches` as props from the router around them.
 */
import { ownPath } from '../../../shared/ownPaths';
import { child, nameOf, type Node, nodes, removeDeadCode } from '../../plugins/ast';
import { Edits, listItem } from '../../plugins/edits';

/** React Router's `SERVER_ONLY_ROUTE_EXPORTS`. */
const SERVER_ONLY_EXPORTS = new Set(['loader', 'action', 'middleware', 'headers']);

/** The exports that are components, and the helper of `react-router` that hands each its props. */
const WRAPPERS: Readonly<Record<string, string>> = {
  default: 'UNSAFE_withComponentProps',
  HydrateFallback: 'UNSAFE_withHydrateFallbackProps',
  ErrorBoundary: 'UNSAFE_withErrorBoundaryProps',
};

const WRAP = '__soroe_routeProps';

function removeServerExports(root: Node, edits: Edits): void {
  nodes(root, 'body').forEach((statement) => {
    if (statement.type !== 'ExportNamedDeclaration') return;
    const declaration = child(statement, 'declaration');
    if (declaration?.type === 'FunctionDeclaration') {
      if (SERVER_ONLY_EXPORTS.has(nameOf(child(declaration, 'id')) ?? '')) edits.remove(statement);
      return;
    }
    if (declaration?.type === 'VariableDeclaration') {
      const all = nodes(declaration, 'declarations');
      const server = all.filter((d) => SERVER_ONLY_EXPORTS.has(nameOf(child(d, 'id')) ?? ''));
      if (server.length === all.length) edits.remove(statement);
      else
        server.forEach((one) => {
          edits.remove(listItem(all, one));
        });
      return;
    }
    const specifiers = nodes(statement, 'specifiers');
    const server = specifiers.filter((s) =>
      SERVER_ONLY_EXPORTS.has(nameOf(child(s, 'exported')) ?? ''),
    );
    if (specifiers.length > 0 && server.length === specifiers.length) edits.remove(statement);
    else
      server.forEach((one) => {
        edits.remove(listItem(specifiers, one));
      });
  });
}

const wrapped = (name: string, code: string): string =>
  `${WRAP}(${JSON.stringify(WRAPPERS[name])}, ${code})`;

/** Wraps the component exports; true when one was wrapped. */
function wrapComponents(root: Node, edits: Edits): boolean {
  let found = false;
  const wrap = (name: string, expression: Node): void => {
    found = true;
    edits.insert(expression.start, `${WRAP}(${JSON.stringify(WRAPPERS[name])}, `);
    edits.insert(expression.end, ')');
  };
  nodes(root, 'body').forEach((statement) => {
    if (edits.isGone(statement)) return;
    const declaration = child(statement, 'declaration');
    if (statement.type === 'ExportDefaultDeclaration') {
      // A function declaration becomes an expression; a class or a type's default is left
      if (declaration !== undefined && !/^(?:Class|TS)/u.test(declaration.type))
        wrap('default', declaration);
      return;
    }
    if (statement.type !== 'ExportNamedDeclaration') return;
    if (declaration?.type === 'FunctionDeclaration') {
      const name = nameOf(child(declaration, 'id')) ?? '';
      if (WRAPPERS[name] === undefined) return;
      found = true;
      edits.insert(
        declaration.start,
        `const ${name} = ${WRAP}(${JSON.stringify(WRAPPERS[name])}, `,
      );
      edits.insert(declaration.end, ');');
      return;
    }
    nodes(declaration, 'declarations').forEach((declarator) => {
      const name = nameOf(child(declarator, 'id')) ?? '';
      const init = child(declarator, 'init');
      if (WRAPPERS[name] !== undefined && init !== undefined) wrap(name, init);
    });
    if (statement['source'] !== null && statement['source'] !== undefined) return;
    const specifiers = nodes(statement, 'specifiers');
    specifiers.forEach((specifier) => {
      const name = nameOf(child(specifier, 'exported')) ?? '';
      const local = nameOf(child(specifier, 'local'));
      if (WRAPPERS[name] === undefined || local === undefined || edits.isGone(specifier)) return;
      found = true;
      const made = `__soroe_${name}`;
      edits.replace(specifier, `${made} as ${name}`);
      edits.append(`const ${made} = ${wrapped(name, local)};`);
    });
  });
  return found;
}

/** The route module `code` for the browser; undefined when nothing changes. */
export function clientRouteModule(code: string, root: Node): string | undefined {
  const edits = new Edits(code);
  removeServerExports(root, edits);
  if (edits.changed) removeDeadCode(root, edits);
  if (wrapComponents(root, edits))
    edits.append(
      `import { routeProps as ${WRAP} } from ${JSON.stringify(ownPath('#internal/compile/frameworks/reactRouter/routeProps'))};`,
    );
  return edits.changed ? edits.toString() : undefined;
}
