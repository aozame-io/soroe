/**
 * The declarations, imports and exports of a module, read from its syntax tree
 * (src/server/project/moduleNames.ts, which also has the files that have none).
 */
import type {
  AnyNode,
  ExportAllDeclaration,
  ExportNamedDeclaration,
  ImportDeclaration,
  Pattern,
} from '#vendor/acorn.js';

/** A name of another module; `*` is all of them. */
export type Binding = { spec: string; name: string };

/** A top-level declaration, as the compiler prints it: no types, comments or formatting. */
type Unit = {
  text: string;
  /** The names it mentions. */
  refs: Set<string>;
  /** What it loads with `import()`. */
  dynamic: string[];
  /** The value of the first `component:` in it, for the meta of a story file. */
  component?: string | undefined;
};

export type ModuleNames = {
  /** By name; `!` is what runs when the module loads without declaring anything. */
  units: Map<string, Unit>;
  /** Which unit declares a name (`const { a, b } = …` is one unit). */
  owner: Map<string, string>;
  imports: Map<string, Binding>;
  exports: Map<string, { local: string } | { from: Binding }>;
  /** `export * from`. */
  stars: string[];
  /** Imported for what they do: `import './button.css'`. */
  bare: string[];
  /** Read as one unit, `*`, that every export stands for (`.vue`, or a module acorn cannot parse). */
  whole: boolean;
};

/** The unit of the statements that declare nothing. */
export const EFFECTS = '!';

export const emptyNames = (whole: boolean): ModuleNames => ({
  units: new Map(),
  owner: new Map(),
  imports: new Map(),
  exports: new Map(),
  stars: [],
  bare: [],
  whole,
});

const isNode = (value: unknown): value is AnyNode =>
  typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string';

const childrenOf = (node: AnyNode): [key: string, child: AnyNode][] =>
  Object.entries(node).flatMap(([key, value]: [string, unknown]) =>
    (Array.isArray(value) ? value : [value]).flatMap((v: unknown): [string, AnyNode][] =>
      isNode(v) ? [[key, v]] : [],
    ),
  );

/** `x.name` and `{ name: … }` mention no variable. */
const isKey = (key: string, parent: AnyNode): boolean =>
  (parent.type === 'MemberExpression' && key === 'property' && !parent.computed) ||
  (parent.type === 'Property' && key === 'key' && !parent.computed && !parent.shorthand);

function readUnit(node: AnyNode, text: string): Unit {
  const unit: Unit = { text, refs: new Set(), dynamic: [] };
  const visit = (at: AnyNode): void => {
    if (at.type === 'Identifier') unit.refs.add(at.name);
    if (at.type === 'ImportExpression' && at.source.type === 'Literal')
      unit.dynamic.push(String(at.source.value));
    if (
      at.type === 'Property' &&
      at.key.type === 'Identifier' &&
      at.key.name === 'component' &&
      at.value.type === 'Identifier'
    )
      unit.component ??= at.value.name;
    childrenOf(at).forEach(([key, child]) => {
      if (!isKey(key, at)) visit(child);
    });
  };
  visit(node);
  return unit;
}

/** The names that a pattern declares. */
function namesIn(pattern: Pattern): string[] {
  if (pattern.type === 'Identifier') return [pattern.name];
  if (pattern.type === 'ObjectPattern')
    return pattern.properties.flatMap((p) =>
      namesIn(p.type === 'RestElement' ? p.argument : p.value),
    );
  if (pattern.type === 'ArrayPattern')
    return pattern.elements.flatMap((e) => (e === null ? [] : namesIn(e)));
  if (pattern.type === 'RestElement') return namesIn(pattern.argument);
  return pattern.type === 'AssignmentPattern' ? namesIn(pattern.left) : [];
}

/** The variable that `Primary.args = …` and `E ||= {}` write to. */
function written(node: AnyNode): string | undefined {
  if (/Function/u.test(node.type)) return undefined;
  if (node.type === 'AssignmentExpression') {
    let target: AnyNode = node.left;
    // oxlint-disable-next-line no-restricted-syntax -- 一番左の名前まで、1 段ずつ降りる
    while (target.type === 'MemberExpression') target = target.object;
    if (target.type === 'Identifier') return target.name;
  }
  return childrenOf(node)
    .map(([, child]) => written(child))
    .find((name) => name !== undefined);
}

/** The name in `import { name }`, which may be a string. */
const nameOf = (node: AnyNode): string =>
  node.type === 'Identifier' ? node.name : node.type === 'Literal' ? String(node.value) : '';

function addUnit(out: ModuleNames, name: string, node: AnyNode, code: string): void {
  const unit = readUnit(node, code.slice(node.start, node.end));
  const before = out.units.get(name);
  if (before === undefined) {
    out.units.set(name, unit);
    return;
  }
  before.text += `\n${unit.text}`;
  before.refs = before.refs.union(unit.refs);
  before.dynamic.push(...unit.dynamic);
  before.component ??= unit.component;
}

function addImport(out: ModuleNames, node: ImportDeclaration): void {
  const spec = String(node.source.value);
  if (node.specifiers.length === 0) out.bare.push(spec);
  node.specifiers.forEach((s) => {
    if (s.type === 'ImportSpecifier')
      out.imports.set(s.local.name, { spec, name: nameOf(s.imported) });
    else
      out.imports.set(s.local.name, {
        spec,
        name: s.type === 'ImportDefaultSpecifier' ? 'default' : '*',
      });
  });
}

function addReexport(out: ModuleNames, node: ExportAllDeclaration): void {
  const spec = String(node.source.value);
  if (isNode(node.exported)) out.exports.set(nameOf(node.exported), { from: { spec, name: '*' } });
  else out.stars.push(spec);
}

export function readTree(code: string, body: readonly AnyNode[]): ModuleNames {
  const out = emptyNames(false);
  const declare = (names: string[], node: AnyNode): string[] => {
    const unit = names[0] ?? EFFECTS;
    names.forEach((name) => {
      out.owner.set(name, unit);
    });
    addUnit(out, unit, node, code);
    return names;
  };
  /** Reads a declaration; gives the names it makes, or nothing for another statement. */
  const declaration = (node: AnyNode): string[] | undefined => {
    if (node.type === 'VariableDeclaration')
      return node.declarations.flatMap((d) => declare(namesIn(d.id), d));
    if (node.type !== 'FunctionDeclaration' && node.type !== 'ClassDeclaration') return undefined;
    return declare(isNode(node.id) ? [node.id.name] : [], node);
  };
  const addExports = (node: ExportNamedDeclaration): void => {
    const names = isNode(node.declaration) ? declaration(node.declaration) : undefined;
    names?.forEach((name) => {
      out.exports.set(name, { local: name });
    });
    const spec = isNode(node.source) ? String(node.source.value) : undefined;
    node.specifiers.forEach((s) => {
      const name = nameOf(s.local);
      out.exports.set(
        nameOf(s.exported),
        spec === undefined ? { local: name } : { from: { spec, name } },
      );
    });
  };
  const later = body.filter((node) => {
    if (node.type === 'ImportDeclaration') addImport(out, node);
    else if (node.type === 'ExportAllDeclaration') addReexport(out, node);
    else if (node.type === 'ExportNamedDeclaration') addExports(node);
    else if (node.type === 'ExportDefaultDeclaration') {
      const { declaration: value } = node;
      const named = 'id' in value && isNode(value.id) ? [value.id.name] : [];
      declare(['default', ...named], value);
      out.exports.set('default', { local: 'default' });
    } else return declaration(node) === undefined;
    return false;
  });
  // After the declarations, which may stand below: `Primary.args = …` is a part of Primary
  later.forEach((node) => {
    const name = node.type === 'ExpressionStatement' ? written(node) : undefined;
    const unit = name === undefined ? undefined : out.owner.get(name);
    addUnit(out, unit ?? EFFECTS, node, code);
  });
  return out;
}
