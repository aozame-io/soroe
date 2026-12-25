/** Finds the call that describes the component of a Svelte stories file. */
import {
  child,
  memberOf,
  nameOf,
  type Node,
  nodes,
  type Range,
  stringOf,
  unwrapped,
  withoutTypeCalls,
} from './ast';

/** Packages `defineMeta` is imported from: ours, and Storybook's (current ones and the old addon). */
const PACKAGES = new Set([
  '@soroe/soroe/svelte',
  '@storybook/svelte',
  '@storybook/svelte-vite',
  '@storybook/sveltekit',
  '@storybook/addon-svelte-csf',
]);
/** The preview file, whose default export has `meta()` (Storybook's `isValidPreviewPath`). */
const PREVIEW_FILE = /(?:^|\/)preview(?:\.[cm]?[jt]sx?)?$/u;

/** `const { Story } = defineMeta({ … })` or `preview.meta({ … })`. */
export type MetaCall = {
  declaration: Range;
  /** The right side of the declaration. */
  init: Range;
  /** The object given to the call. */
  argument: Node;
  /** Local name of `Story`. */
  story: string;
  /** The package `defineMeta` comes from; undefined for `preview.meta()`. */
  importSource?: Range | undefined;
  /** `meta` in `const meta = preview.meta({ … })`. */
  metaName?: string | undefined;
};

type Imports = {
  /** Local name of `defineMeta`, and where the package's name is written. */
  defineMeta?: { local: string; source: Node };
  previews: Set<string>;
};

const LEGACY = new Set(['Meta', 'Story', 'Template']);

function readImports(statements: readonly Node[]): Imports {
  const found: Imports = { previews: new Set() };
  statements
    .filter((s) => s.type === 'ImportDeclaration')
    .forEach((statement) => {
      const source = child(statement, 'source');
      const from = stringOf(source) ?? '';
      nodes(statement['specifiers']).forEach((specifier) => {
        const local = nameOf(child(specifier, 'local'));
        const imported = nameOf(child(specifier, 'imported'));
        if (source === undefined || local === undefined) return;
        if (PREVIEW_FILE.test(from)) found.previews.add(local);
        if (!PACKAGES.has(from)) return;
        if (LEGACY.has(imported ?? '') && statement['importKind'] !== 'type')
          throw new Error(
            'the <Meta>, <Story> and <Template> components of the old Svelte CSF are not supported: use defineMeta() in <script module>',
          );
        if (imported === 'defineMeta') found.defineMeta = { local, source };
      });
    });
  return found;
}

/** Local name of `Story` in `const { Story } = …`. */
function storyIn(declarator: Node | undefined): string | undefined {
  const property = nodes(child(declarator, 'id')?.['properties']).find(
    (p) => p.type === 'Property' && nameOf(child(p, 'key')) === 'Story',
  );
  return nameOf(child(property, 'value'));
}

/** The `defineMeta()` or `preview.meta()` call; undefined when the file imports neither. */
export function findMetaCall(statements: readonly Node[]): MetaCall | undefined {
  const { defineMeta, previews } = readImports(statements);
  const declarations = statements
    .filter((s) => s.type === 'VariableDeclaration')
    .flatMap((declaration) => {
      const [declarator] = nodes(declaration['declarations']);
      const init = child(declarator, 'init');
      const value = withoutTypeCalls(init);
      return init === undefined || value === undefined
        ? []
        : [{ declaration, declarator, init, value }];
    });
  const calls = declarations.flatMap((d) => {
    const callee = d.value.type === 'CallExpression' ? child(d.value, 'callee') : undefined;
    if (defineMeta !== undefined && nameOf(callee) === defineMeta.local)
      return [{ ...d, isFactory: false }];
    if (memberOf(callee) !== 'meta') return [];
    const object = nameOf(withoutTypeCalls(child(callee, 'object'))) ?? '';
    if (previews.has(object)) return [{ ...d, isFactory: true }];
    if (object === 'preview')
      throw new Error("preview.meta() needs `import preview from '…/preview'` in <script module>");
    return [];
  });
  const [found, second] = calls;
  if (found === undefined) {
    if (defineMeta === undefined && previews.size === 0) return undefined;
    throw new Error('no `const { Story } = defineMeta({ … })` in <script module>');
  }
  if (second !== undefined)
    throw new Error('a stories file has one meta: call defineMeta() or preview.meta() once');
  const metaName = found.isFactory ? nameOf(child(found.declarator, 'id')) : undefined;
  const story =
    storyIn(found.declarator) ??
    declarations
      .filter((d) => metaName !== undefined && nameOf(d.value) === metaName)
      .map((d) => storyIn(d.declarator))
      .find((s) => s !== undefined);
  if (story === undefined)
    throw new Error('take `Story` out of the call: `const { Story } = defineMeta({ … })`');
  const [argument] = nodes(found.value['arguments']);
  if (argument === undefined || unwrapped(argument)?.type !== 'ObjectExpression')
    throw new Error('the meta must be an object literal, so that it can be indexed');
  return {
    declaration: found.declaration,
    init: found.init,
    argument,
    story,
    importSource: found.isFactory ? undefined : defineMeta?.source,
    metaName,
  };
}
